from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.meetings import Meeting
from models.user import User
from models.contact import Contact
from models.lead import Lead
from utils.activity_logger import log_activity, log_field_changes
from datetime import datetime
import json
import traceback

meetings_bp = Blueprint("meetings", __name__)

MANAGE_ROLES = {"admin", "hr", "superadmin"}


def _get_email(row):
    """Best-effort email lookup across differing model field names"""
    for field in ("email", "email_address", "work_email", "primary_email"):
        val = getattr(row, field, None)
        if val:
            return val
    return None


def _resolve(ids_raw, model, name_fields, with_email=False):
    """Resolve list of IDs to [{id, name}] (or [{id, name, email}]) objects —
    safely skips raw email addresses or text logs"""
    if not ids_raw:
        return []

    # Normalize to list of strings
    if isinstance(ids_raw, list):
        ids = [str(v) for v in ids_raw if v is not None]
    elif isinstance(ids_raw, str):
        raw = ids_raw.strip()
        if raw.startswith("{") and raw.endswith("}"):
            raw = raw.strip("{}")
            ids = [v.strip() for v in raw.split(",") if v.strip()]
        else:
            try:
                parsed = json.loads(raw)
                ids = [str(v) for v in parsed] if isinstance(parsed, list) else []
            except Exception:
                ids = [v.strip() for v in raw.split(",") if v.strip()]
    else:
        ids = []

    if not ids:
        return []

    valid_db_ids = []
    text_fallbacks = []

    # Filter out email addresses or non-numeric/non-UUID textual descriptions before hitting Postgres
    for i in ids:
        if "@" in i or "." in i:
            entry = {"id": i, "name": i}
            if with_email:
                entry["email"] = i if "@" in i else None
            text_fallbacks.append(entry)
        else:
            valid_db_ids.append(i)

    result = list(text_fallbacks)
    if not valid_db_ids:
        return result

    # Try integer lookups first, fallback to string matching safely
    try:
        try:
            int_ids = [int(x) for x in valid_db_ids]
            rows = model.query.filter(model.id.in_(int_ids)).all()
        except (ValueError, TypeError):
            rows = model.query.filter(model.id.in_(valid_db_ids)).all()

        for row in rows:
            display = None
            for field in name_fields:
                display = getattr(row, field, None)
                if display:
                    break
            entry = {"id": str(row.id), "name": display or f"#{row.id}"}
            if with_email:
                entry["email"] = _get_email(row)
            result.append(entry)
    except Exception as e:
        print(f"Skipping database resolve matching fallback for error: {e}")
        for remaining_id in valid_db_ids:
            entry = {"id": remaining_id, "name": remaining_id}
            if with_email:
                entry["email"] = None
            result.append(entry)

    return result


def _enrich(meeting):
    """Add resolved attendee names and explicit string transformations to prevent UI rendering dropouts"""
    if hasattr(meeting, "to_dict"):
        data = meeting.to_dict()
    else:
        data = {c.name: getattr(meeting, c.name) for c in meeting.__table__.columns}

    # Format date fallbacks directly to match what the frontend expects
    if meeting.meeting_time:
        try:
            data["date_start"] = meeting.meeting_time.strftime("%Y-%m-%d")
            data["time_start"] = meeting.meeting_time.strftime("%H:%M")
        except Exception:
            pass

    data["attendees_users"] = _resolve(
        data.get("attendees_users"), User,
        ["fullname", "full_name", "username", "name"],
        with_email=True,
    )
    data["attendees_contacts"] = _resolve(
        data.get("attendees_contacts"), Contact,
        ["full_name", "fullname", "name", "first_name"],
        with_email=True,
    )
    data["attendees_leads"] = _resolve(
        data.get("attendees_leads"), Lead,
        ["full_name", "fullname", "name", "first_name"],
        with_email=True,
    )
    data["followers"] = _resolve(
        data.get("followers"), User,
        ["fullname", "full_name", "username", "name"],
    )
    return data


def _actor_name(user_id):
    u = User.query.get(user_id)
    if not u:
        return "Someone"
    return getattr(u, "fullname", None) or getattr(u, "username", None) or "Someone"


def _user_is_attendee(meeting, user_id):
    """Check if user_id exists in attendees_users — supports both int and UUID"""
    try:
        ids = json.loads(meeting.attendees_users or "[]")
        return str(user_id) in [str(i) for i in ids]
    except Exception:
        return False


def _can_access_meeting(meeting, user_id):
    """Meeting VIEW visibility - separate from the stricter manage check
    used for create/update/delete below. A creator, assignee, or
    attendee can still see a meeting even though only admin/HR can
    edit or delete it."""
    if not meeting:
        return False
    if str(meeting.user_id) == str(user_id):
        return True
    if meeting.assigned_user_id and str(meeting.assigned_user_id) == str(user_id):
        return True
    if _user_is_attendee(meeting, user_id):
        return True
    return False


# ── ALL meetings (meetings list page) ──
@meetings_bp.route("/meetings", methods=["GET"])
@jwt_required()
def get_meetings():
    try:
        user_id = get_jwt_identity()
        
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        all_meetings = Meeting.query.order_by(Meeting.id.desc()).all()
        my = []

        # Admin or HR roles bypass isolation filters and get to view the complete schedule grid
        if user_role in MANAGE_ROLES:
            for m in all_meetings:
                my.append(_enrich(m))
        else:
            # Standard restrictive sorting for employee profile permissions
            for m in all_meetings:
                if _can_access_meeting(m, user_id):
                    my.append(_enrich(m))

        return jsonify(my), 200
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ── MY meetings — Dashboard sidebar & Calendar ──
@meetings_bp.route("/meetings/my", methods=["GET"])
@jwt_required()
def get_my_meetings():
    return get_meetings()


@meetings_bp.route("/meetings/<int:meeting_id>", methods=["GET"])
@jwt_required()
def get_meeting(meeting_id):
    user_id = get_jwt_identity()
    m = Meeting.query.get_or_404(meeting_id)
    
    current_user = User.query.get(user_id)
    user_role = str(getattr(current_user, "role", "employee")).lower()

    if user_role not in MANAGE_ROLES and not _can_access_meeting(m, user_id):
        return jsonify({"error": "Meeting not found"}), 404
        
    return jsonify(_enrich(m)), 200


@meetings_bp.route("/meetings", methods=["POST"])
@jwt_required()
def create_meeting():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()
        if user_role not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can create new meetings"}), 403

        data    = request.get_json()

        if not data.get("title"):
            return jsonify({"error": "Name is required"}), 400

        m = Meeting(
            user_id          = user_id,
            title            = data.get("title", "").strip(),
            client_name      = data.get("client_name", "").strip(),
            platform         = data.get("platform", "").strip(),
            meeting_link     = data.get("meeting_link", "").strip(),
            status           = data.get("status", "Planned"),
            date_start       = data.get("date_start", ""),
            date_end         = data.get("date_end", ""),
            time_start       = data.get("time_start", ""),
            time_end         = data.get("time_end", ""),
            duration         = data.get("duration", "1h"),
            description      = data.get("description", ""),
            parent_type      = data.get("parent_type", "Account"),
            parent_name      = data.get("parent_name", ""),
            assigned_user    = data.get("assigned_user", ""),
            assigned_user_id = data.get("assigned_user_id", ""),
            teams            = data.get("teams", ""),
        )

        if hasattr(m, 'set_attendees_users'): m.set_attendees_users(data.get("attendees_users", []))
        if hasattr(m, 'set_attendees_contacts'): m.set_attendees_contacts(data.get("attendees_contacts", []))
        if hasattr(m, 'set_attendees_leads'): m.set_attendees_leads(data.get("attendees_leads", []))
        if hasattr(m, 'set_attendees_opportunities'): m.set_attendees_opportunities(data.get("attendees_opportunities", []))

        try:
            if data.get("date_start") and data.get("time_start"):
                m.meeting_time = datetime.fromisoformat(
                    data["date_start"] + "T" + data["time_start"]
                )
        except Exception:
            pass

        db.session.add(m)
        db.session.commit()

        log_activity(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            action="created",
            entity_type="Meeting",
            entity_id=m.id,
            entity_name=m.title,
            related_type=m.parent_type,
            related_name=m.parent_name,
            team=m.teams,
        )

        return jsonify(_enrich(m)), 201

    except Exception as e:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@meetings_bp.route("/meetings/<int:meeting_id>", methods=["PUT"])
@jwt_required()
def update_meeting(meeting_id):
    try:
        user_id = get_jwt_identity()
        m = Meeting.query.get_or_404(meeting_id)
        
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Was `user_role not in ["admin","hr"] and str(m.user_id) != str(user_id)`,
        # which (a) let the meeting's own creator edit it even as a plain
        # employee, and (b) never included "superadmin" at all, blocking
        # a superadmin from editing any meeting they didn't personally
        # create. Per the CRM's permission model, create/edit/update/
        # delete is admin & HR (& superadmin) only - everyone else is
        # view-only, regardless of ownership.
        if user_role not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can edit meetings"}), 403

        data = request.get_json()

        tracked_fields = [
            "title", "status", "date_start", "date_end", "time_start", "time_end",
            "duration", "parent_type", "parent_name", "assigned_user",
            "meeting_link", "platform", "teams",
        ]
        before = {f: getattr(m, f) for f in tracked_fields}

        for field in [
            "title", "client_name", "platform", "meeting_link",
            "status", "date_start", "date_end", "time_start", "time_end",
            "duration", "description", "parent_type", "parent_name",
            "assigned_user", "assigned_user_id", "teams",
        ]:
            if field in data:
                setattr(m, field, data[field])

        if "attendees_users" in data and hasattr(m, 'set_attendees_users'): m.set_attendees_users(data["attendees_users"])
        if "attendees_contacts" in data and hasattr(m, 'set_attendees_contacts'): m.set_attendees_contacts(data["attendees_contacts"])
        if "attendees_leads" in data and hasattr(m, 'set_attendees_leads'): m.set_attendees_leads(data["attendees_leads"])
        if "attendees_opportunities" in data and hasattr(m, 'set_attendees_opportunities'): m.set_attendees_opportunities(data["attendees_opportunities"])

        try:
            if m.date_start and m.time_start:
                m.meeting_time = datetime.fromisoformat(
                    m.date_start + "T" + m.time_start
                )
        except Exception:
            pass

        db.session.commit()

        changes = [
            (f, before[f], getattr(m, f))
            for f in tracked_fields
            if str(before[f]) != str(getattr(m, f))
        ]
        log_field_changes(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            entity_type="Meeting",
            entity_id=m.id,
            entity_name=m.title,
            changes=changes,
            team=m.teams,
        )

        return jsonify(_enrich(m)), 200

    except Exception as e:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@meetings_bp.route("/meetings/<int:meeting_id>", methods=["DELETE"])
@jwt_required()
def delete_meeting(meeting_id):
    try:
        user_id = get_jwt_identity()
        m = Meeting.query.get_or_404(meeting_id)
        
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        if user_role not in MANAGE_ROLES:
            return jsonify({"error": "Only admin or HR can delete meetings"}), 403
            
        meeting_title = m.title
        meeting_team = m.teams
        db.session.delete(m)
        db.session.commit()

        log_activity(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            action="deleted",
            entity_type="Meeting",
            entity_id=meeting_id,
            entity_name=meeting_title,
            team=meeting_team,
        )

        return jsonify({"message": "Meeting deleted"}), 200
    except Exception as e:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ── NEW: toggle follow/unfollow for the current user ──
@meetings_bp.route("/meetings/<int:meeting_id>/follow", methods=["POST"])
@jwt_required()
def toggle_follow_meeting(meeting_id):
    try:
        user_id = get_jwt_identity()
        m = Meeting.query.get_or_404(meeting_id)

        current = m.get_followers() if hasattr(m, "get_followers") else []
        if str(user_id) in [str(i) for i in current]:
            current = [i for i in current if str(i) != str(user_id)]
            following = False
        else:
            current.append(user_id)
            following = True

        m.set_followers(current)
        db.session.commit()

        return jsonify({
            "following": following,
            "followers": _resolve(m.get_followers(), User, ["fullname", "full_name", "username", "name"]),
        }), 200
    except Exception as e:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500