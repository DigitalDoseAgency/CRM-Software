from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.lead import Lead
from utils.permissions import get_current_user, get_role, apply_owner_scope

leads_bp = Blueprint("leads", __name__)

MANAGE_ROLES = {"admin", "hr", "superadmin"}


@leads_bp.route("/leads", methods=["GET"])
@leads_bp.route("/leads/my", methods=["GET"])
@jwt_required()
def get_leads():
    try:
        user, user_id = get_current_user()
        campaign_id = request.args.get("campaign_id", type=int)

        query = Lead.query.order_by(Lead.created_at.desc())
        if campaign_id is not None:
            query = query.filter(Lead.campaign_id == campaign_id)

        # admin/hr -> all leads, manager -> team's leads, employee -> own leads
        # (viewing stays scoped this way - it's only create/edit/delete
        # that are locked to admin/hr per the CRM's permission model)
        query = apply_owner_scope(query, Lead, "user_id", user, user_id)

        leads = query.all()
        return jsonify([l.to_dict() for l in leads]), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch leads: {str(e)}"}), 500


@leads_bp.route("/leads", methods=["POST"])
@jwt_required()
def create_lead():
    try:
        user, user_id = get_current_user()
        if get_role(user) not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can create new leads"}), 403

        data = request.get_json()
        if not data.get("first_name"):
            return jsonify({"error": "First name is required"}), 400

        lead = Lead(
            user_id            = user_id,
            salutation         = data.get("salutation", "").strip(),
            first_name         = data.get("first_name", "").strip(),
            last_name          = data.get("last_name", "").strip(),
            account_name       = data.get("account_name", "").strip(),
            email              = data.get("email", "").strip(),
            phone              = data.get("phone", "").strip(),
            phone_type         = data.get("phone_type", "Mobile").strip(),
            website            = data.get("website", "").strip(),
            address_street     = data.get("address_street", "").strip(),
            address_city       = data.get("address_city", "").strip(),
            address_state      = data.get("address_state", "").strip(),
            address_postal     = data.get("address_postal", "").strip(),
            address_country    = data.get("address_country", "").strip(),
            industry           = data.get("industry", "").strip(),
            status             = data.get("status", "New").strip(),
            opportunity_amount = data.get("opportunity_amount", "").strip(),
            source             = data.get("source", "").strip(),
            campaign           = data.get("campaign", "").strip(),
            campaign_id        = data.get("campaign_id"),
            assigned_user      = data.get("assigned_user", "").strip(),
            team               = data.get("team", "").strip(),
            title              = data.get("title", "").strip(),
            description        = data.get("description", "").strip(),
        )
        db.session.add(lead)
        db.session.commit()
        return jsonify(lead.to_dict()), 201
    except Exception as e:
        # Without a rollback, a failed insert leaves the SQLAlchemy
        # session in an aborted transaction state - every request after
        # this one would then fail too, even valid ones, until the app
        # restarted.
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@leads_bp.route("/leads/<int:lead_id>", methods=["PUT"])
@jwt_required()
def update_lead(lead_id):
    try:
        user, user_id = get_current_user()

        # Was can_access_record(), which also let a lead's own creator
        # or a manager over their team edit it. Per the CRM's permission
        # model, create/edit/update/delete is admin & HR only - everyone
        # else is view-only, regardless of ownership or team.
        if get_role(user) not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can edit leads"}), 403

        lead = Lead.query.get_or_404(lead_id)

        data = request.get_json()
        for field in [
            "salutation", "first_name", "last_name", "account_name",
            "email", "phone", "phone_type", "website",
            "address_street", "address_city", "address_state",
            "address_postal", "address_country", "industry",
            "status", "opportunity_amount", "source", "campaign",
            "campaign_id", "assigned_user", "team", "title", "description",
        ]:
            if field in data:
                setattr(lead, field, data[field])

        db.session.commit()
        return jsonify(lead.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@leads_bp.route("/leads/<int:lead_id>", methods=["DELETE"])
@jwt_required()
def delete_lead(lead_id):
    try:
        user, user_id = get_current_user()

        if get_role(user) not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can delete leads"}), 403

        lead = Lead.query.get_or_404(lead_id)

        db.session.delete(lead)
        db.session.commit()
        return jsonify({"message": "Lead deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500