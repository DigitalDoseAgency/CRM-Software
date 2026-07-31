from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.sales_target import SalesTarget
from models.user import User
from datetime import datetime

sales_targets_bp = Blueprint("sales_targets", __name__)

ADMIN_ROLES = ["admin", "hr", "superadmin"]


def _can_view_target(target, user_id, user_role):
    """Read-scoping only: admin/hr see everything, everyone else sees just
    what they created. Mutations (create/update/delete) are locked down
    separately to admin/hr only via _is_admin_hr."""
    if not target:
        return False
    if str(user_role).lower() in ADMIN_ROLES:
        return True
    return str(target.user_id) == str(user_id)


def _is_admin_hr(user_role):
    return str(user_role).lower() in ADMIN_ROLES


def _parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


@sales_targets_bp.route("/sales-targets", methods=["GET"])
@jwt_required()
def get_sales_targets():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        all_targets = SalesTarget.query.order_by(SalesTarget.created_at.desc()).all()
        accessible = [t.to_dict() for t in all_targets if _can_view_target(t, user_id, user_role)]

        return jsonify(accessible), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch sales targets: {str(e)}"}), 500


@sales_targets_bp.route("/sales-targets", methods=["POST"])
@jwt_required()
def create_sales_target():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Only admin/HR can create new sales targets. Editing/viewing an
        # existing target is unaffected by this check.
        if user_role not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can create sales targets"}), 403

        data = request.get_json()
        if not data.get("name"):
            return jsonify({"error": "Name is required"}), 400

        target = SalesTarget(
            user_id         = user_id,
            name            = data.get("name", "").strip(),
            assigned_user   = data.get("assigned_user", "").strip(),
            team            = data.get("team", "").strip(),
            target_amount   = data.get("target_amount") or None,
            achieved_amount = data.get("achieved_amount") or 0,
            start_date      = _parse_date(data.get("start_date")),
            end_date        = _parse_date(data.get("end_date")),
            status          = data.get("status", "Active").strip(),
            description     = data.get("description", "").strip(),
            contact_ids     = SalesTarget.stringify_ids(data.get("contact_ids")),
            lead_ids        = SalesTarget.stringify_ids(data.get("lead_ids")),
            account_ids     = SalesTarget.stringify_ids(data.get("account_ids")),
        )
        db.session.add(target)
        db.session.commit()
        return jsonify(target.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to create sales target: {str(e)}"}), 500


@sales_targets_bp.route("/sales-targets/<int:target_id>", methods=["PUT"])
@jwt_required()
def update_sales_target(target_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Only admin/hr can edit sales targets — matches Calls/Tasks/Cases rules.
        if not _is_admin_hr(user_role):
            return jsonify({"error": "Only admin or HR can edit sales targets"}), 403

        target = SalesTarget.query.get_or_404(target_id)
        data = request.get_json()

        if "name" in data:
            target.name = data["name"]
        if "assigned_user" in data:
            target.assigned_user = data["assigned_user"]
        if "team" in data:
            target.team = data["team"]
        if "target_amount" in data:
            target.target_amount = data["target_amount"]
        if "achieved_amount" in data:
            target.achieved_amount = data["achieved_amount"]
        if "start_date" in data:
            target.start_date = _parse_date(data["start_date"])
        if "end_date" in data:
            target.end_date = _parse_date(data["end_date"])
        if "status" in data:
            target.status = data["status"]
        if "description" in data:
            target.description = data["description"]
        if "contact_ids" in data:
            target.contact_ids = SalesTarget.stringify_ids(data["contact_ids"])
        if "lead_ids" in data:
            target.lead_ids = SalesTarget.stringify_ids(data["lead_ids"])
        if "account_ids" in data:
            target.account_ids = SalesTarget.stringify_ids(data["account_ids"])

        db.session.commit()
        return jsonify(target.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to update sales target: {str(e)}"}), 500


@sales_targets_bp.route("/sales-targets/bulk-delete", methods=["POST"])
@jwt_required()
def bulk_delete_sales_targets():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        if not _is_admin_hr(user_role):
            return jsonify({"error": "Only admin or HR can delete sales targets"}), 403

        data = request.get_json() or {}
        ids = [i for i in data.get("ids", []) if i]

        if not ids:
            return jsonify({"error": "No IDs provided"}), 400

        matches = SalesTarget.query.filter(SalesTarget.id.in_(ids)).all()
        if not matches:
            return jsonify({"error": "No matching sales targets found"}), 404

        for t in matches:
            db.session.delete(t)
        db.session.commit()

        return jsonify({"message": f"{len(matches)} sales target(s) deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to delete sales targets: {str(e)}"}), 500


@sales_targets_bp.route("/sales-targets/<int:target_id>", methods=["DELETE"])
@jwt_required()
def delete_sales_target(target_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Only admin/hr can delete sales targets — matches Calls/Tasks/Cases rules.
        if not _is_admin_hr(user_role):
            return jsonify({"error": "Only admin or HR can delete sales targets"}), 403

        target = SalesTarget.query.get_or_404(target_id)
        db.session.delete(target)
        db.session.commit()
        return jsonify({"message": "Sales target deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Failed to delete sales target: {str(e)}"}), 500