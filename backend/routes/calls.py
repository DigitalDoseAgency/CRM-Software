from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.call import Call
from models.user import User
from utils.activity_logger import log_activity, log_field_changes

calls_bp = Blueprint("calls", __name__)


def _can_access_call(call, user_id, user_role, current_user):
    """Bypasses row filters if the active account holds elevated admin/hr rights"""
    if not call:
        return False
    
    # 🌟 Administrative role permission bypass check
    if str(user_role).lower() in ["admin", "hr", "superadmin"]:
        return True
        
    # Standard employee constraints fallback logic
    if str(call.user_id) == str(user_id):
        return True
        
    if call.assigned_user and current_user:
        assigned = str(call.assigned_user).strip().lower()
        if assigned in {str(current_user.username).strip().lower(), str(current_user.fullname).strip().lower()}:
            return True
            
    return False


def _actor_name(user_id):
    u = User.query.get(user_id)
    if not u:
        return "Someone"
    return getattr(u, "fullname", None) or getattr(u, "username", None) or "Someone"


@calls_bp.route("/calls", methods=["GET"])
@calls_bp.route("/calls/my", methods=["GET"])
@jwt_required()
def get_calls():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        
        # Read the explicit role key parameters to verify profile privileges
        user_role = str(getattr(current_user, "role", "employee")).lower()
        
        all_calls = Call.query.order_by(Call.created_at.desc()).all()
        accessible_calls = []
        
        for c in all_calls:
            if _can_access_call(c, user_id, user_role, current_user):
                accessible_calls.append(c.to_dict())
                
        return jsonify(accessible_calls), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch records: {str(e)}"}), 500


@calls_bp.route("/calls/<call_id>", methods=["GET"])
@jwt_required()
def get_call(call_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    user_role = str(getattr(current_user, "role", "employee")).lower()
    
    call = Call.query.get_or_404(str(call_id))
    
    if not _can_access_call(call, user_id, user_role, current_user):
        return jsonify({"error": "Not found"}), 404
        
    return jsonify(call.to_dict()), 200


@calls_bp.route("/calls", methods=["POST"])
@jwt_required()
def create_call():
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    user_role = str(getattr(current_user, "role", "employee")).lower()
    if user_role not in ["admin", "hr", "superadmin"]:
        return jsonify({"error": "Only admin or HR can create new calls"}), 403

    data = request.get_json()
    if not data.get("name"):
        return jsonify({"error": "Name is required"}), 400

    call = Call(
        user_id            = user_id,
        name               = data.get("name", "").strip(),
        status             = data.get("status", "Planned"),
        direction          = data.get("direction", "Outbound"),
        date_start         = data.get("date_start", ""),
        date_end           = data.get("date_end", ""),
        time_start         = data.get("time_start", ""),
        time_end           = data.get("time_end", ""),
        duration           = data.get("duration", "5m"),
        description        = data.get("description", ""),
        parent_type        = data.get("parent_type", "Account"),
        parent_name        = data.get("parent_name", ""),
        assigned_user      = data.get("assigned_user", ""),
        teams              = data.get("teams", ""),
        attendees_users    = data.get("attendees_users", ""),
        attendees_contacts = data.get("attendees_contacts", ""),
        attendees_leads    = data.get("attendees_leads", ""),
    )
    db.session.add(call)
    db.session.commit()

    log_activity(
        actor_id=user_id,
        actor_name=_actor_name(user_id),
        action="created",
        entity_type="Call",
        entity_id=call.id,
        entity_name=call.name,
        related_type=call.parent_type,
        related_name=call.parent_name,
        team=call.teams,
    )

    return jsonify(call.to_dict()), 201


@calls_bp.route("/calls/<call_id>", methods=["PUT"])
@jwt_required()
def update_call(call_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    user_role = str(getattr(current_user, "role", "employee")).lower()

    if user_role not in ["admin", "hr", "superadmin"]:
        return jsonify({"error": "Only admin or HR can edit calls"}), 403

    call = Call.query.get_or_404(str(call_id))

    data = request.get_json()

    tracked_fields = [
        "name", "status", "direction", "date_start", "date_end",
        "time_start", "time_end", "duration", "parent_type",
        "parent_name", "assigned_user", "teams",
    ]
    before = {f: getattr(call, f) for f in tracked_fields}

    for field in [
        "name", "status", "direction", "date_start", "date_end",
        "time_start", "time_end", "duration", "description",
        "parent_type", "parent_name", "assigned_user", "teams",
        "attendees_users", "attendees_contacts", "attendees_leads",
    ]:
        if field in data:
            setattr(call, field, data[field])
            
    db.session.commit()

    changes = [
        (f, before[f], getattr(call, f))
        for f in tracked_fields
        if str(before[f]) != str(getattr(call, f))
    ]
    log_field_changes(
        actor_id=user_id,
        actor_name=_actor_name(user_id),
        entity_type="Call",
        entity_id=call.id,
        entity_name=call.name,
        changes=changes,
        team=call.teams,
    )

    return jsonify(call.to_dict()), 200


@calls_bp.route("/calls/<call_id>", methods=["DELETE"])
@jwt_required()
def delete_call(call_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    user_role = str(getattr(current_user, "role", "employee")).lower()

    if user_role not in ["admin", "hr", "superadmin"]:
        return jsonify({"error": "Only admin or HR can delete calls"}), 403

    call = Call.query.get_or_404(str(call_id))

    call_name = call.name
    call_team = call.teams
    db.session.delete(call)
    db.session.commit()

    log_activity(
        actor_id=user_id,
        actor_name=_actor_name(user_id),
        action="deleted",
        entity_type="Call",
        entity_id=call_id,
        entity_name=call_name,
        team=call_team,
    )

    return jsonify({"message": "Call deleted"}), 200