from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.working_time_calendar import WorkingTimeCalendar, WorkingTimeException, DAYS
from models.user import User
from models.team import Team
from utils.permissions import get_current_user, get_role, ADMIN_ROLES
from datetime import datetime

working_time_calendars_bp = Blueprint("working_time_calendars", __name__)


def _require_admin():
    """Returns an error response tuple if the current user isn't admin/HR,
    otherwise None."""
    actor, actor_id = get_current_user()
    if get_role(actor) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can manage working time calendars"}), 403
    return None


def _parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


def _apply_schedule_fields(calendar, data):
    for day in DAYS:
        if f"{day}_enabled" in data:
            setattr(calendar, f"{day}_enabled", bool(data[f"{day}_enabled"]))
        if f"{day}_schedule" in data:
            setattr(calendar, f"{day}_schedule", data[f"{day}_schedule"] or [])


@working_time_calendars_bp.route("/working-time-calendars", methods=["GET"])
@jwt_required()
def get_working_time_calendars():
    calendars = WorkingTimeCalendar.query.order_by(WorkingTimeCalendar.name).all()
    return jsonify([c.to_dict(include_exceptions=False) for c in calendars]), 200


@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>", methods=["GET"])
@jwt_required()
def get_working_time_calendar(calendar_id):
    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    data = calendar.to_dict()

    team_ids = calendar.teams or []
    user_ids = calendar.users or []

    teams = Team.query.filter(Team.id.in_(team_ids)).all() if team_ids else []
    users = User.query.filter(User.id.in_(user_ids)).all() if user_ids else []

    data["team_details"] = [{"id": t.id, "name": t.name} for t in teams]
    data["user_details"] = [{"id": u.id, "fullname": u.fullname, "username": u.username} for u in users]

    return jsonify(data), 200


@working_time_calendars_bp.route("/working-time-calendars", methods=["POST"])
@jwt_required()
def create_working_time_calendar():
    err = _require_admin()
    if err:
        return err

    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    data = request.get_json() or {}

    if not data.get("name"):
        return jsonify({"error": "Name is required"}), 400

    # If this one is marked default, unset any existing default.
    if data.get("is_default"):
        WorkingTimeCalendar.query.filter_by(is_default=True).update({"is_default": False})

    calendar = WorkingTimeCalendar(
        name=data.get("name", "").strip(),
        time_zone=data.get("time_zone", "UTC").strip(),
        is_default=bool(data.get("is_default", False)),
        description=(data.get("description") or "").strip(),
        teams=data.get("teams", []),
        users=data.get("users", []),
        created_by=getattr(current_user, "fullname", None) or getattr(current_user, "username", None),
    )
    _apply_schedule_fields(calendar, data)

    db.session.add(calendar)
    db.session.commit()
    return jsonify(calendar.to_dict()), 201


@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>", methods=["PUT"])
@jwt_required()
def update_working_time_calendar(calendar_id):
    err = _require_admin()
    if err:
        return err

    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    data = request.get_json() or {}

    if data.get("is_default") and not calendar.is_default:
        WorkingTimeCalendar.query.filter_by(is_default=True).update({"is_default": False})

    for field in ["name", "time_zone", "is_default", "description", "teams", "users"]:
        if field in data:
            setattr(calendar, field, data[field])

    _apply_schedule_fields(calendar, data)

    db.session.commit()
    return jsonify(calendar.to_dict()), 200


@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>", methods=["DELETE"])
@jwt_required()
def delete_working_time_calendar(calendar_id):
    err = _require_admin()
    if err:
        return err

    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    db.session.delete(calendar)
    db.session.commit()
    return jsonify({"message": "Working time calendar deleted"}), 200


# ── Exceptions ──────────────────────────────────────────────

@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>/exceptions", methods=["POST"])
@jwt_required()
def add_exception(calendar_id):
    err = _require_admin()
    if err:
        return err

    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    data = request.get_json() or {}

    if data.get("type") not in ("Working", "Non-working"):
        return jsonify({"error": "type must be 'Working' or 'Non-working'"}), 400
    if not data.get("date_start") or not data.get("date_end"):
        return jsonify({"error": "date_start and date_end are required"}), 400

    exception = WorkingTimeException(
        calendar_id=calendar.id,
        type=data["type"],
        date_start=_parse_date(data["date_start"]),
        date_end=_parse_date(data["date_end"]),
        name=(data.get("name") or "").strip(),
    )
    db.session.add(exception)
    db.session.commit()
    return jsonify(exception.to_dict()), 201


@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>/exceptions/<int:exception_id>", methods=["DELETE"])
@jwt_required()
def delete_exception(calendar_id, exception_id):
    err = _require_admin()
    if err:
        return err

    exception = WorkingTimeException.query.filter_by(id=exception_id, calendar_id=calendar_id).first_or_404()
    db.session.delete(exception)
    db.session.commit()
    return jsonify({"message": "Exception deleted"}), 200


# ── Teams / Users association (mirrors teams.py members pattern) ──────

@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>/teams/<team_id>", methods=["POST"])
@jwt_required()
def add_team(calendar_id, team_id):
    err = _require_admin()
    if err:
        return err

    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    if not Team.query.get(team_id):
        return jsonify({"error": "Team not found"}), 404

    teams = list(calendar.teams or [])
    if team_id not in teams:
        teams.append(team_id)
    calendar.teams = teams
    db.session.commit()
    return jsonify(calendar.to_dict()), 200


@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>/teams/<team_id>", methods=["DELETE"])
@jwt_required()
def remove_team(calendar_id, team_id):
    err = _require_admin()
    if err:
        return err

    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    calendar.teams = [t for t in (calendar.teams or []) if t != team_id]
    db.session.commit()
    return jsonify(calendar.to_dict()), 200


@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>/users/<user_id>", methods=["POST"])
@jwt_required()
def add_user(calendar_id, user_id):
    err = _require_admin()
    if err:
        return err

    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    if not User.query.get(user_id):
        return jsonify({"error": "User not found"}), 404

    users = list(calendar.users or [])
    if user_id not in users:
        users.append(user_id)
    calendar.users = users
    db.session.commit()
    return jsonify(calendar.to_dict()), 200


@working_time_calendars_bp.route("/working-time-calendars/<calendar_id>/users/<user_id>", methods=["DELETE"])
@jwt_required()
def remove_user(calendar_id, user_id):
    err = _require_admin()
    if err:
        return err

    calendar = WorkingTimeCalendar.query.get_or_404(calendar_id)
    calendar.users = [u for u in (calendar.users or []) if u != user_id]
    db.session.commit()
    return jsonify(calendar.to_dict()), 200