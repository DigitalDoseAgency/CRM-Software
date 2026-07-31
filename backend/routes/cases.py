from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.cases import Case
from models.user import User
from utils.activity_logger import log_activity, log_field_changes
from utils.permissions import (
    get_current_user, get_role, apply_owner_scope_any
)

cases_bp = Blueprint("cases", __name__)


def _actor_name(user_id):
    u = User.query.get(user_id)
    if not u:
        return "Someone"
    return getattr(u, "fullname", None) or getattr(u, "username", None) or "Someone"


# GET all cases
@cases_bp.route("/cases", methods=["GET"])
@jwt_required()
def get_cases():
    try:
        user, user_id = get_current_user()

        query = Case.query.order_by(Case.created_at.desc())
        # admin/hr -> all cases, manager -> team's cases, employee -> cases they created or are assigned
        query = apply_owner_scope_any(query, Case, ["user_id", "assigned_user_id"], user, user_id)

        cases = query.all()
        return jsonify([c.to_dict() for c in cases]), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch cases: {str(e)}"}), 500


# POST create a new case
@cases_bp.route("/cases", methods=["POST"])
@jwt_required()
def create_case():
    try:
        user, user_id = get_current_user()
        if get_role(user) not in {"admin", "hr", "superadmin"}:
            return jsonify({"error": "Only admin or HR can create new cases"}), 403

        data = request.get_json()

        def to_int(val):
            if val in (None, ""):
                return None
            return int(val)

        if not data.get("title"):
            return jsonify({"error": "Case name is required"}), 400

        # An empty string ("") is not the same as NULL for a NOT NULL foreign key —
        # Postgres will reject it as a foreign-key violation, not treat it as "no user".
        assigned_user_id = data.get("assigned_user_id") or None
        if not assigned_user_id:
            return jsonify({"error": "Assigned user is required"}), 400

        # Counts all cases to generate sequential tracking numbers correctly
        case_count = Case.query.count()
        case_number = str(case_count + 1).zfill(2)

        new_case = Case(
            user_id          = user_id,
            assigned_user_id = assigned_user_id,
            title            = data.get("title", "").strip(),
            number           = case_number,
            type             = data.get("type", "Question"),
            status           = data.get("status", "New"),
            priority         = data.get("priority", "Normal"),
            contact          = (data.get("contact") or "").strip(),
            account_id       = to_int(data.get("account_id")),
            description      = (data.get("description") or "").strip(),
        )

        db.session.add(new_case)
        db.session.commit()

        log_activity(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            action="created",
            entity_type="Case",
            entity_id=new_case.id,
            entity_name=new_case.title,
        )

        return jsonify(new_case.to_dict()), 201

    except ValueError as e:
        db.session.rollback()
        return jsonify({"error": f"Invalid field value: {str(e)}"}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to save case: {str(e)}"}), 500


# PUT update an existing case
@cases_bp.route("/cases/<int:case_id>", methods=["PUT"])
@jwt_required()
def update_case(case_id):
    try:
        user, user_id = get_current_user()

        # Only admin/hr can edit cases — matches Calls/Tasks module rules.
        if get_role(user) not in {"admin", "hr", "superadmin"}:
            return jsonify({"error": "Only admin or HR can edit cases"}), 403

        case = Case.query.get_or_404(case_id)

        data = request.get_json()

        # Updateable fields for Cases
        fields = [
            "user_id", "assigned_user_id", "title", "type", "status", "priority",
            "contact", "account_id", "description"
        ]

        tracked_fields = ["title", "type", "status", "priority", "contact", "assigned_user_id"]
        before = {f: getattr(case, f) for f in tracked_fields}

        for field in fields:
            if field in data:
                # Guard the same NOT NULL FK issue on update
                if field == "assigned_user_id" and not data[field]:
                    continue
                setattr(case, field, data[field])

        db.session.commit()

        changes = [
            (f, before[f], getattr(case, f))
            for f in tracked_fields
            if str(before[f]) != str(getattr(case, f))
        ]
        log_field_changes(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            entity_type="Case",
            entity_id=case.id,
            entity_name=case.title,
            changes=changes,
        )

        return jsonify(case.to_dict()), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to update case: {str(e)}"}), 500


# DELETE a case
@cases_bp.route("/cases/<int:case_id>", methods=["DELETE"])
@jwt_required()
def delete_case(case_id):
    try:
        user, user_id = get_current_user()

        # Only admin/hr can delete cases — matches Calls/Tasks module rules.
        if get_role(user) not in {"admin", "hr", "superadmin"}:
            return jsonify({"error": "Only admin or HR can delete cases"}), 403

        case = Case.query.get_or_404(case_id)

        case_title = case.title
        db.session.delete(case)
        db.session.commit()

        log_activity(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            action="deleted",
            entity_type="Case",
            entity_id=case_id,
            entity_name=case_title,
        )

        return jsonify({"message": "Case deleted"}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to delete case: {str(e)}"}), 500


# BULK DELETE (Useful for the toolbar "Delete" button)
@cases_bp.route("/cases/bulk-delete", methods=["POST"])
@jwt_required()
def bulk_delete_cases():
    try:
        user, user_id = get_current_user()
        role = get_role(user)

        # Only admin/hr can bulk-delete cases — matches Calls/Tasks module rules.
        if role not in {"admin", "hr", "superadmin"}:
            return jsonify({"error": "Only admin or HR can delete cases"}), 403

        data = request.get_json()
        case_ids = data.get("ids", [])

        if not case_ids:
            return jsonify({"error": "No IDs provided"}), 400

        allowed = Case.query.filter(Case.id.in_(case_ids)).all()

        if not allowed:
            return jsonify({"error": "No matching cases found"}), 404

        actor_name = _actor_name(user_id)
        for c in allowed:
            log_activity(
                actor_id=user_id,
                actor_name=actor_name,
                action="deleted",
                entity_type="Case",
                entity_id=c.id,
                entity_name=c.title,
            )
            db.session.delete(c)

        db.session.commit()

        return jsonify({"message": f"{len(allowed)} cases deleted"}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to delete cases: {str(e)}"}), 500