from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.team import Team
from models.user import User
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

teams_bp = Blueprint("teams", __name__)


@teams_bp.route("/teams", methods=["GET"])
@jwt_required()
def get_teams():
    actor, actor_id = get_current_user()
    is_manager_role = get_role(actor) in ADMIN_ROLES

    all_teams = Team.query.order_by(Team.name).all()

    if is_manager_role:
        teams = all_teams
    else:
        # Non-admin/hr only ever see the team(s) they're actually a
        # member of - not every team in the company.
        teams = [t for t in all_teams if str(actor_id) in (t.members or [])]

    result = []
    for t in teams:
        data = t.to_dict()
        member_ids = t.members or []
        positions = t.positions or {}
        users = User.query.filter(User.id.in_(member_ids)).all() if member_ids else []
        data["users"] = [{
            "id": u.id,
            "fullname": u.fullname,
            "username": u.username,
            "role": u.role,
            "email": u.email,
            "position": positions.get(u.id) or None,
        } for u in users]
        result.append(data)
    return jsonify(result), 200


@teams_bp.route("/teams/<team_id>", methods=["GET"])
@jwt_required()
def get_team(team_id):
    actor, actor_id = get_current_user()
    team = Team.query.get_or_404(team_id)

    if get_role(actor) not in ADMIN_ROLES and str(actor_id) not in (team.members or []):
        return jsonify({"error": "Unauthorized"}), 403

    data = team.to_dict()

    member_ids = team.members or []
    positions = team.positions or {}

    users = User.query.filter(User.id.in_(member_ids)).all() if member_ids else []

    data["users"] = [{
        "id": u.id,
        "fullname": u.fullname,
        "username": u.username,
        "role": u.role,
        "email": u.email,
        "position": positions.get(u.id) or None,
    } for u in users]

    return jsonify(data), 200


def _require_manage(current_user):
    return get_role(current_user) in ADMIN_ROLES


@teams_bp.route("/teams", methods=["POST"])
@jwt_required()
def create_team():
    # None of the write routes below had any permission check before -
    # any logged-in user could create/edit/delete teams or their
    # membership. Now admin/hr only.
    user, user_id = get_current_user()
    if not _require_manage(user):
        return jsonify({"error": "Only admin or HR can create teams"}), 403

    data = request.get_json()
    if not data.get("name"):
        return jsonify({"error": "Name is required"}), 400

    team = Team(
        name=data.get("name", "").strip(),
        roles=data.get("roles", "").strip(),
        position_list=data.get("position_list", "").strip(),
        layout_set=data.get("layout_set", "").strip(),
        working_time_calendar=data.get("working_time_calendar", "").strip(),
        description=data.get("description", "").strip(),
        members=data.get("members", []),
        positions=data.get("positions", {}),
    )
    db.session.add(team)
    db.session.commit()
    return jsonify(team.to_dict()), 201


@teams_bp.route("/teams/<team_id>", methods=["PUT"])
@jwt_required()
def update_team(team_id):
    user, user_id = get_current_user()
    if not _require_manage(user):
        return jsonify({"error": "Only admin or HR can edit teams"}), 403

    team = Team.query.get_or_404(team_id)
    data = request.get_json()
    for field in ["name", "roles", "position_list", "layout_set",
                  "working_time_calendar", "description", "members", "positions"]:
        if field in data:
            setattr(team, field, data[field])
    db.session.commit()
    return jsonify(team.to_dict()), 200


@teams_bp.route("/teams/<team_id>/members", methods=["POST"])
@jwt_required()
def add_team_member(team_id):
    """Add a user to a team, optionally with a position label."""
    user, user_id = get_current_user()
    if not _require_manage(user):
        return jsonify({"error": "Only admin or HR can manage team membership"}), 403

    team = Team.query.get_or_404(team_id)
    data = request.get_json() or {}
    target_user_id = data.get("user_id")
    position = data.get("position")

    if not target_user_id:
        return jsonify({"error": "user_id is required"}), 400
    if not User.query.get(target_user_id):
        return jsonify({"error": "User not found"}), 404

    members = list(team.members or [])
    positions = dict(team.positions or {})

    if target_user_id not in members:
        members.append(target_user_id)
    if position:
        positions[target_user_id] = position

    team.members = members
    team.positions = positions
    db.session.commit()
    return jsonify(team.to_dict()), 200


@teams_bp.route("/teams/<team_id>/members/<user_id>", methods=["DELETE"])
@jwt_required()
def remove_team_member(team_id, user_id):
    actor, actor_id = get_current_user()
    if not _require_manage(actor):
        return jsonify({"error": "Only admin or HR can manage team membership"}), 403

    team = Team.query.get_or_404(team_id)

    members = [m for m in (team.members or []) if m != user_id]
    positions = dict(team.positions or {})
    positions.pop(user_id, None)

    team.members = members
    team.positions = positions
    db.session.commit()
    return jsonify(team.to_dict()), 200


@teams_bp.route("/teams/<team_id>", methods=["DELETE"])
@jwt_required()
def delete_team(team_id):
    user, user_id = get_current_user()
    if not _require_manage(user):
        return jsonify({"error": "Only admin or HR can delete teams"}), 403

    team = Team.query.get_or_404(team_id)
    db.session.delete(team)
    db.session.commit()
    return jsonify({"message": "Team deleted"}), 200