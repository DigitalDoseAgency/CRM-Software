from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.campaign import Campaign
from utils.activity_logger import log_activity, log_field_changes
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

try:
    from models.user import User
except ImportError:
    User = None

try:
    from models.team import Team
except ImportError:
    Team = None

try:
    from models.lead import Lead
except ImportError:
    Lead = None

try:
    from models.opportunity import Opportunity
except ImportError:
    Opportunity = None

campaigns_bp = Blueprint("campaigns", __name__, url_prefix="/api/campaigns")


def _display_name(entity):
    """Best-effort resolution of a human-readable name from a User/Team row."""
    if entity is None:
        return None
    for attr in ("name", "full_name", "fullname", "username"):
        value = getattr(entity, attr, None)
        if value:
            return value
    first = getattr(entity, "first_name", None)
    last = getattr(entity, "last_name", None)
    if first or last:
        return f"{first or ''} {last or ''}".strip()
    email = getattr(entity, "email", None)
    if email:
        return email.split("@")[0]
    return f"#{entity.id}"


def _current_actor():
    """Used for activity-log attribution only."""
    try:
        actor, actor_id = get_current_user()
    except Exception:
        actor, actor_id = None, None

    if not actor:
        return actor_id or "system", "Someone"

    return actor_id, (getattr(actor, "fullname", None) or getattr(actor, "username", None) or "Someone")


def _parse_float(value):
    if value is None or str(value).strip() == "":
        return None
    try:
        return float(value)
    except (ValueError, TypeError):
        return None


def _parse_str(value):
    if value is None or str(value).strip() == "" or str(value).strip() == "None":
        return None
    return str(value).strip()


# GET all campaigns
@campaigns_bp.route("/", methods=["GET"])
@jwt_required()
def get_campaigns():
    user, user_id = get_current_user()
    role = get_role(user)

    campaigns = Campaign.query.all()

    result = []
    for c in campaigns:
        if role not in ADMIN_ROLES and str(c.assigned_user_id) != str(user_id):
            continue

        assigned_user = User.query.get(c.assigned_user_id) if (User and c.assigned_user_id) else None
        
        team = None
        if Team and c.team_id:
            team = Team.query.get(c.team_id)

        campaign_leads = []
        campaign_opps = []
        if Lead and hasattr(Lead, "campaign_id"):
            for l in Lead.query.filter_by(campaign_id=c.id).all():
                resolved_name = (
                    getattr(l, "full_name", None) or 
                    getattr(l, "name", None) or 
                    getattr(l, "first_name", None) or 
                    "--"
                )
                campaign_leads.append({
                    "id": l.id,
                    "full_name": resolved_name,
                    "account_name": getattr(l, "account_name", ""),
                    "status": getattr(l, "status", ""),
                    "email": getattr(l, "email", ""),
                })
        if Opportunity and hasattr(Opportunity, "campaign_id"):
            campaign_opps = [
                {
                    "id": o.id,
                    "name": o.name,
                    "account_name": getattr(o, "account_name", ""),
                    "stage": getattr(o, "stage", ""),
                    "amount": getattr(o, "amount", 0),
                }
                for o in Opportunity.query.filter_by(campaign_id=c.id).all()
            ]

        result.append({
            "id": c.id,
            "name": c.name,
            "status": c.status,
            "type": c.type,
            "start_date": str(c.start_date) if c.start_date else None,
            "end_date": str(c.end_date) if c.end_date else None,
            "budget": c.budget,
            "description": c.description,
            "assigned_user_id": c.assigned_user_id,
            "assigned_user_name": _display_name(assigned_user),
            "team_id": c.team_id,
            "team_name": _display_name(team),
            "leads": campaign_leads,
            "opportunities": campaign_opps,
        })

    return jsonify(result)


# CREATE campaign
@campaigns_bp.route("/", methods=["POST"])
@jwt_required()
def create_campaign():
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can create campaigns"}), 403

    data = request.json or {}

    campaign = Campaign(
        name=data.get("name"),
        status=data.get("status") or None,
        type=data.get("type") or None,
        start_date=datetime.strptime(data.get("start_date"), "%Y-%m-%d").date() if data.get("start_date") else None,
        end_date=datetime.strptime(data.get("end_date"), "%Y-%m-%d").date() if data.get("end_date") else None,
        budget=_parse_float(data.get("budget")),
        assigned_user_id=_parse_str(data.get("assigned_user_id")),
        team_id=_parse_str(data.get("team_id")),
        description=data.get("description"),
    )

    db.session.add(campaign)
    db.session.commit()

    lead_ids = data.get("lead_ids", [])
    if Lead and hasattr(Lead, "campaign_id"):
        Lead.query.filter_by(campaign_id=campaign.id).update({Lead.campaign_id: None}, synchronize_session=False)
        if lead_ids:
            Lead.query.filter(Lead.id.in_(lead_ids)).update({Lead.campaign_id: campaign.id}, synchronize_session=False)

    opp_ids = data.get("opportunity_ids", [])
    if Opportunity and hasattr(Opportunity, "campaign_id"):
        Opportunity.query.filter_by(campaign_id=campaign.id).update({Opportunity.campaign_id: None}, synchronize_session=False)
        if opp_ids:
            Opportunity.query.filter(Opportunity.id.in_(opp_ids)).update({Opportunity.campaign_id: campaign.id}, synchronize_session=False)

    db.session.commit()

    actor_id, actor_name = _current_actor()
    team = Team.query.get(campaign.team_id) if (Team and campaign.team_id) else None
    log_activity(
        actor_id=actor_id,
        actor_name=actor_name,
        action="created",
        entity_type="Campaign",
        entity_id=campaign.id,
        entity_name=campaign.name,
        team=_display_name(team),
    )

    return jsonify({"message": "Campaign created"}), 201


# DELETE campaign
@campaigns_bp.route("/<int:id>", methods=["DELETE"])
@jwt_required()
def delete_campaign(id):
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can delete campaigns"}), 403

    campaign = Campaign.query.get_or_404(id)

    campaign_name = campaign.name
    team = Team.query.get(campaign.team_id) if (Team and campaign.team_id) else None
    team_name = _display_name(team)

    db.session.delete(campaign)
    db.session.commit()

    actor_id, actor_name = _current_actor()
    log_activity(
        actor_id=actor_id,
        actor_name=actor_name,
        action="deleted",
        entity_type="Campaign",
        entity_id=id,
        entity_name=campaign_name,
        team=team_name,
    )

    return jsonify({"message": "Deleted"})


# UPDATE campaign
@campaigns_bp.route("/<int:id>", methods=["PUT"])
@jwt_required()
def update_campaign(id):
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can edit campaigns"}), 403

    campaign = Campaign.query.get_or_404(id)
    data = request.json or {}

    tracked_fields = ["name", "status", "type", "budget", "assigned_user_id", "team_id"]
    before = {f: getattr(campaign, f) for f in tracked_fields}

    campaign.name = data.get("name")
    campaign.status = data.get("status") or None
    campaign.type = data.get("type") or None
    campaign.start_date = datetime.strptime(data.get("start_date"), "%Y-%m-%d").date() if data.get("start_date") else None
    campaign.end_date = datetime.strptime(data.get("end_date"), "%Y-%m-%d").date() if data.get("end_date") else None
    campaign.budget = _parse_float(data.get("budget"))
    campaign.description = data.get("description")
    campaign.assigned_user_id = _parse_str(data.get("assigned_user_id"))
    campaign.team_id = _parse_str(data.get("team_id"))

    lead_ids = data.get("lead_ids")
    if lead_ids is not None and Lead and hasattr(Lead, "campaign_id"):
        Lead.query.filter_by(campaign_id=campaign.id).update({Lead.campaign_id: None}, synchronize_session=False)
        if lead_ids:
            Lead.query.filter(Lead.id.in_(lead_ids)).update({Lead.campaign_id: campaign.id}, synchronize_session=False)

    opp_ids = data.get("opportunity_ids")
    if opp_ids is not None and Opportunity and hasattr(Opportunity, "campaign_id"):
        Opportunity.query.filter_by(campaign_id=campaign.id).update({Opportunity.campaign_id: None}, synchronize_session=False)
        if opp_ids:
            Opportunity.query.filter(Opportunity.id.in_(opp_ids)).update({Opportunity.campaign_id: campaign.id}, synchronize_session=False)

    db.session.commit()

    actor_id, actor_name = _current_actor()
    team = Team.query.get(campaign.team_id) if (Team and campaign.team_id) else None
    changes = [
        (f, before[f], getattr(campaign, f))
        for f in tracked_fields
        if str(before[f]) != str(getattr(campaign, f))
    ]
    log_field_changes(
        actor_id=actor_id,
        actor_name=actor_name,
        entity_type="Campaign",
        entity_id=campaign.id,
        entity_name=campaign.name,
        changes=changes,
        team=_display_name(team),
    )

    return jsonify({"message": "Updated"})