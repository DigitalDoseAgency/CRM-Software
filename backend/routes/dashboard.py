from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.user import User
from models.account import Account
from models.call import Call
from models.deals import Deal
from models.emails import Email
from models.tasks import Task
from models.cases import Case
from models.meetings import Meeting
from models.lead import Lead
from extensions import db
from sqlalchemy import func

dashboard_bp = Blueprint("dashboard", __name__)

@dashboard_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def dashboard():
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    is_admin = getattr(current_user, "role", "employee").lower() in ["admin", "hr", "superadmin"]

    # Helper to count records safely
    def get_count(model, filter_attr=None):
        query = model.query
        if not is_admin and filter_attr:
            query = query.filter(filter_attr == user_id)
        return query.count()

    # Get Base Metrics
    emails = get_count(Email, Email.user_id)
    calls = get_count(Call, Call.user_id)
    deals = get_count(Deal, Deal.user_id)
    customers = get_count(Account, Account.user_id)
    
    pending_tasks = Task.query.filter(Task.status.in_(["Pending", "In Process", "Planned"])).filter(Task.user_id == user_id if not is_admin else True).count()
    
    # Helper to format lists
    def get_list(model, filter_attr=None, limit=10):
        query = model.query
        if not is_admin and filter_attr:
            query = query.filter(filter_attr == user_id)
        return query.order_by(model.id.desc()).limit(limit).all()

    # Format Tasks for Calendar matching
    tasks = get_list(Task, Task.user_id)
    tasks_list = [{
        "id": t.id,
        "title": getattr(t, "title", "Untitled Task"),
        "date": t.due_date.strftime("%d %b %Y") if hasattr(t, "due_date") and t.due_date else "",
        "status": getattr(t, "status", "Pending")
    } for t in tasks]

    # Format Cases
    cases = get_list(Case, Case.user_id, limit=5)
    cases_list = [{
        "id": c.id,
        "title": getattr(c, 'title', 'Untitled Case'),
        "status": getattr(c, 'status', 'Open'),
        "priority": getattr(c, 'priority', 'Medium')
    } for c in cases]

    # Format Meetings
    meetings = get_list(Meeting, Meeting.user_id, limit=5)
    meetings_list = [{
        "id": m.id,
        "title": getattr(m, 'title', 'Untitled Meeting'),
        "date": m.meeting_time.strftime("%d %b %Y") if hasattr(m, 'meeting_time') and m.meeting_time else "",
        "time": m.meeting_time.strftime("%H:%M") if hasattr(m, 'meeting_time') and m.meeting_time else "",
        "platform": getattr(m, 'platform', 'Google Meet')
    } for m in meetings]

    # Safe fallbacks for UI Math
    safe_calls = calls or 0
    safe_emails = emails or 0
    safe_deals = deals or 0
    safe_customers = customers or 0
    safe_tasks = pending_tasks or 0

    return jsonify({
        "global": {
            "members": User.query.count() or 0, 
            "total_customers": Account.query.count() or 0,
            "active_now": Call.query.count() or 0
        },
        "user": {
            "calls": safe_calls,
            "emails": safe_emails,
            "deals": safe_deals,
            "customers": safe_customers,
            "pending_tasks": safe_tasks,
            "repeated_customers": round(safe_customers * 0.3),
            "average_deals": round(safe_deals / 2) if safe_deals > 1 else safe_deals,
            "estimated_calls": safe_calls + safe_tasks + 4,
            "tasks_list": tasks_list,
            "cases_list": cases_list,
            "meetings_list": meetings_list
        }
    })

@dashboard_bp.route("/dashboard/sales", methods=["GET"])
@jwt_required()
def sales_dashboard():
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    is_admin = getattr(current_user, "role", "employee").lower() in ["admin", "hr", "superadmin"]
    
    try:
        # Base queries setup
        base_query = db.session.query(
            func.to_char(Deal.created_at, 'YYYY-MM').label('month'),
            func.sum(Deal.deal_value).label('total')
        )
        
        source_query = db.session.query(
            Deal.status, func.count(Deal.id)
        )
        
        opp_query = Deal.query
        lead_query = Lead.query

        # Apply Admin filter override
        if not is_admin:
            base_query = base_query.filter(Deal.user_id == user_id)
            source_query = source_query.filter(Deal.user_id == user_id)
            opp_query = opp_query.filter(Deal.user_id == user_id)
            lead_query = lead_query.filter(Lead.user_id == user_id)

        # Execute queries (Removed limits to show all data)
        revenue_data = base_query.group_by('month').order_by('month').all()
        source_data = source_query.group_by(Deal.status).all()
        my_opportunities = opp_query.order_by(Deal.created_at.desc()).all()
        my_leads = lead_query.order_by(Lead.id.desc()).all()
        
        return jsonify({
            "revenue_by_month": [{"month": r[0], "amount": float(r[1])} for r in revenue_data],
            "source_data": [{"name": s[0] or "Direct", "value": s[1]} for s in source_data],
            "my_opportunities": [{"id": o.id, "name": f"Deal #{o.id}", "amount": float(o.deal_value), "stage": o.status} for o in my_opportunities],
            "my_leads": [{"id": l.id, "name": l.to_dict()['full_name'], "status": l.status} for l in my_leads]
        })
    except Exception as e:
        print(f"DEBUG ERROR: {e}")
        return jsonify({"error": str(e)}), 500