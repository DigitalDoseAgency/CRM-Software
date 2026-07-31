from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.opportunity import Opportunity
from models.user import User

opportunities_bp = Blueprint("opportunities", __name__)

MANAGE_ROLES = {"admin", "hr", "superadmin"}


def _can_view_opp(opp, user_id, user_role):
    """Viewing stays scoped to admin/hr seeing everything and everyone
    else seeing their own - separate from the stricter manage check
    used for create/update/delete below."""
    if not opp:
        return False
    if str(user_role).lower() in MANAGE_ROLES:
        return True
    return str(opp.user_id) == str(user_id)


@opportunities_bp.route("/opportunities", methods=["GET"])
@opportunities_bp.route("/opportunities/my", methods=["GET"])
@jwt_required()
def get_opportunities():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        campaign_id = request.args.get("campaign_id", type=int)

        query = Opportunity.query.order_by(Opportunity.created_at.desc())
        if campaign_id is not None:
            query = query.filter(Opportunity.campaign_id == campaign_id)

        all_opps = query.all()
        accessible_opps = []

        for o in all_opps:
            if _can_view_opp(o, user_id, user_role):
                accessible_opps.append(o.to_dict())

        return jsonify(accessible_opps), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch opportunities: {str(e)}"}), 500


@opportunities_bp.route("/opportunities", methods=["POST"])
@jwt_required()
def create_opportunity():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()
        if user_role not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can create new opportunities"}), 403

        data = request.get_json()
        if not data.get("name"):
            return jsonify({"error": "Name is required"}), 400

        opp = Opportunity(
            user_id        = user_id,
            name           = data.get("name", "").strip(),
            account_name   = data.get("account_name", "").strip(),
            stage          = data.get("stage", "Prospecting").strip(),
            amount         = data.get("amount", "").strip(),
            probability    = data.get("probability", "").strip(),
            close_date     = data.get("close_date", "").strip(),
            contacts       = data.get("contacts", "").strip(),
            lead_source    = data.get("lead_source", "").strip(),
            campaign_id    = data.get("campaign_id"),
            assigned_user  = data.get("assigned_user", "").strip(),
            team           = data.get("team", "").strip(),
            email          = data.get("email", "").strip(),
            phone          = data.get("phone", "").strip(),
            address_country= data.get("address_country", "").strip(),
            description    = data.get("description", "").strip(),
        )
        db.session.add(opp)
        db.session.commit()
        return jsonify(opp.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@opportunities_bp.route("/opportunities/<int:opp_id>", methods=["PUT", "PATCH"])
@jwt_required()
def update_opportunity(opp_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Was _can_access_opp(), which also let the opportunity's own
        # creator edit it. Per the CRM's permission model, create/edit/
        # update/delete is admin & HR only - everyone else is view-only,
        # regardless of ownership.
        if user_role not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can edit opportunities"}), 403

        opp = Opportunity.query.get_or_404(opp_id)

        data = request.get_json()
        for field in [
            "name", "account_name", "stage", "amount", "probability",
            "close_date", "contacts", "lead_source", "campaign_id",
            "assigned_user", "team", "email", "phone", "address_country", "description",
        ]:
            if field in data:
                setattr(opp, field, data[field])

        db.session.commit()
        return jsonify(opp.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@opportunities_bp.route("/opportunities/<int:opp_id>", methods=["DELETE"])
@jwt_required()
def delete_opportunity(opp_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        if user_role not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can delete opportunities"}), 403

        opp = Opportunity.query.get_or_404(opp_id)

        db.session.delete(opp)
        db.session.commit()
        return jsonify({"message": "Opportunity deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500