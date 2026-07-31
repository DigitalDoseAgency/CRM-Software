from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.activity_log import ActivityLog
from models.user import User
from models.team import Team

activity_bp = Blueprint("activity", __name__)


def _user_team_names(user_id):
    """Every team name the current user is a member of."""
    names = []
    for t in Team.query.all():
        members = t.members or []
        if str(user_id) in [str(m) for m in members]:
            names.append(t.name)
    return names


@activity_bp.route("/stream", methods=["GET"])
@jwt_required()
def get_stream():
    """
    'My' stream: activity I performed myself, or activity tagged with a
    team I belong to. Note: some modules (Project, ProjectTask) don't
    have a team field yet, so those events currently only show up here
    when *you* were the one who did them — everything shows in Global
    Stream regardless.
    """
    try:
        user_id = get_jwt_identity()
        my_teams = _user_team_names(user_id)

        limit = int(request.args.get("limit", 100))

        entries = (
            ActivityLog.query
            .order_by(ActivityLog.created_at.desc())
            .limit(500)
            .all()
        )

        scoped = [
            e for e in entries
            if str(e.actor_id) == str(user_id)
            or (e.team and any(t in (e.team or "") for t in my_teams))
        ][:limit]

        return jsonify([e.to_dict() for e in scoped]), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch stream: {str(e)}"}), 500


@activity_bp.route("/global-stream", methods=["GET"])
@jwt_required()
def get_global_stream():
    """Everything, unscoped — admin-style view of all activity."""
    try:
        limit = int(request.args.get("limit", 150))
        entries = (
            ActivityLog.query
            .order_by(ActivityLog.created_at.desc())
            .limit(limit)
            .all()
        )
        return jsonify([e.to_dict() for e in entries]), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch global stream: {str(e)}"}), 500