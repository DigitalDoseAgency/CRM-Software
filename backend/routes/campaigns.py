from flask import Blueprint, request, jsonify
from extensions import db
from models.campaign import Campaign
from datetime import datetime

campaigns_bp = Blueprint("campaigns", __name__, url_prefix="/api/campaigns")

# GET all campaigns
@campaigns_bp.route("/", methods=["GET"])
def get_campaigns():
    campaigns = Campaign.query.all()

    result = []
    for c in campaigns:
        result.append({
            "id": c.id,
            "name": c.name,
            "status": c.status,
            "type": c.type,
            "start_date": str(c.start_date) if c.start_date else None,
            "end_date": str(c.end_date) if c.end_date else None,
            "budget": c.budget,
        })

    return jsonify(result)


# CREATE campaign
@campaigns_bp.route("/", methods=["POST"])
def create_campaign():
    data = request.json

    campaign = Campaign(
        name=data.get("name"),
        status=data.get("status"),
        type=data.get("type"),
        start_date=datetime.strptime(data.get("start_date"), "%Y-%m-%d") if data.get("start_date") else None,
        end_date=datetime.strptime(data.get("end_date"), "%Y-%m-%d") if data.get("end_date") else None,
        budget=data.get("budget"),
        assigned_user_id=data.get("assigned_user_id"),
        team_id=data.get("team_id"),
        description=data.get("description"),
    )

    db.session.add(campaign)
    db.session.commit()

    return jsonify({"message": "Campaign created"}), 201


# DELETE campaign
@campaigns_bp.route("/<int:id>", methods=["DELETE"])
def delete_campaign(id):
    campaign = Campaign.query.get_or_404(id)
    db.session.delete(campaign)
    db.session.commit()

    return jsonify({"message": "Deleted"})


@campaigns_bp.route("/<int:id>", methods=["PUT"])
def update_campaign(id):
    campaign = Campaign.query.get_or_404(id)
    data = request.json

    campaign.name = data.get("name")
    campaign.status = data.get("status")
    campaign.type = data.get("type")
    campaign.budget = data.get("budget")
    campaign.description = data.get("description")

    db.session.commit()

    return jsonify({"message": "Updated"})