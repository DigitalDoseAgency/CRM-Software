from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from sqlalchemy import func, case
from extensions import db
from models.opportunity import Opportunity

analytics_bp = Blueprint("analytics", __name__)

@analytics_bp.route("/analytics/sales", methods=["GET"])
@jwt_required()
def get_sales_analytics():
    try:
        stage_data = db.session.query(
            func.coalesce(Opportunity.stage, "Unknown").label("stage"),
            func.sum(func.cast(Opportunity.amount, db.Float)).label("total")
        ).group_by(func.coalesce(Opportunity.stage, "Unknown")).all()

        source_data = db.session.query(
            func.coalesce(Opportunity.lead_source, "Unknown").label("source"),
            func.count(Opportunity.id).label("count")
        ).group_by(func.coalesce(Opportunity.lead_source, "Unknown")).all()

        user_data = db.session.query(
            func.coalesce(Opportunity.assigned_user, "Unassigned").label("user"),
            func.sum(func.cast(Opportunity.amount, db.Float)).label("amount"),
            func.count(Opportunity.id).label("count")
        ).group_by(func.coalesce(Opportunity.assigned_user, "Unassigned")).all()

        # Fixed Pipeline Query for PostgreSQL
        coalesced_stage = func.coalesce(Opportunity.stage, "Unknown")
        pipeline_data = db.session.query(
            coalesced_stage.label("stage"),
            func.count(Opportunity.id).label("count")
        ).group_by(coalesced_stage).order_by(
            case(
                (coalesced_stage == 'Prospecting', 1),
                (coalesced_stage == 'Qualification', 2),
                (coalesced_stage == 'Proposal', 3),
                (coalesced_stage == 'Negotiation', 4),
                (coalesced_stage == 'Closed Won', 5),
                else_=6
            )
        ).all()

        return jsonify({
            "by_stage": [{"stage": str(row.stage), "total": float(row.total or 0)} for row in stage_data],
            "by_source": [{"source": str(row.source), "count": int(row.count)} for row in source_data],
            "by_user": [{"user": str(row.user), "amount": float(row.amount or 0), "count": int(row.count)} for row in user_data],
            "pipeline": [{"stage": str(row.stage), "count": int(row.count)} for row in pipeline_data]
        }), 200

    except Exception as e:
        print(f"Analytics Error: {e}")
        return jsonify({"error": str(e)}), 500