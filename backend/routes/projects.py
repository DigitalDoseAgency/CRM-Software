from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.project import Project
from models.user import User
from datetime import datetime
from utils.permissions import ADMIN_ROLES

projects_bp = Blueprint("projects", __name__)


def _can_access_project(project, user_id, user_role):
    """Read-access check used for GET routes only. Write operations
    (create/update/delete) are gated separately below to admin/HR."""
    if not project:
        return False
    if str(user_role).lower() in ADMIN_ROLES:
        return True
    return str(project.user_id) == str(user_id)


def _parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


def _parse_members(value):
    if value is None:
        return ""
    if isinstance(value, list):
        return ", ".join(str(v).strip() for v in value if str(v).strip())
    return str(value).strip()


@projects_bp.route("/projects", methods=["GET"])
@jwt_required()
def get_projects():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        all_projects = Project.query.order_by(Project.created_at.desc()).all()
        accessible = [p.to_dict() for p in all_projects if _can_access_project(p, user_id, user_role)]

        return jsonify(accessible), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch projects: {str(e)}"}), 500


@projects_bp.route("/projects/<int:project_id>", methods=["GET"])
@jwt_required()
def get_project(project_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        project = Project.query.get_or_404(project_id)
        if not _can_access_project(project, user_id, user_role):
            return jsonify({"error": "Unauthorized"}), 403

        return jsonify(project.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@projects_bp.route("/projects", methods=["POST"])
@jwt_required()
def create_project():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Only admin/HR can create projects - everyone else is view-only.
        if user_role not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can create projects"}), 403

        data = request.get_json()
        if not data.get("name"):
            return jsonify({"error": "Name is required"}), 400

        project = Project(
            user_id      = user_id,
            name         = data.get("name", "").strip(),
            account      = (data.get("account") or "").strip(),
            board        = (data.get("board") or "General").strip(),
            status       = (data.get("status") or "Active").strip(),
            team_id      = data.get("team_id") or None,
            date_start   = _parse_date(data.get("date_start")),
            date_end     = _parse_date(data.get("date_end")),
            members      = _parse_members(data.get("members")),
            description  = (data.get("description") or "").strip(),
            created_by   = getattr(current_user, "fullname", None) or getattr(current_user, "username", None),
        )
        db.session.add(project)
        db.session.commit()
        return jsonify(project.to_dict()), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@projects_bp.route("/projects/<int:project_id>", methods=["PUT"])
@jwt_required()
def update_project(project_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Editing is admin/HR only now, regardless of who created the
        # project - same rule as create/delete.
        if user_role not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can edit projects"}), 403

        project = Project.query.get_or_404(project_id)

        data = request.get_json()

        if "name" in data:
            project.name = data["name"]
        if "account" in data:
            project.account = data["account"]
        if "board" in data:
            project.board = data["board"]
        if "status" in data:
            project.status = data["status"]
        if "team_id" in data:
            project.team_id = data["team_id"] or None
        if "date_start" in data:
            project.date_start = _parse_date(data["date_start"])
        if "date_end" in data:
            project.date_end = _parse_date(data["date_end"])
        if "members" in data:
            project.members = _parse_members(data["members"])
        if "description" in data:
            project.description = data["description"]

        db.session.commit()
        return jsonify(project.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@projects_bp.route("/projects/<int:project_id>", methods=["DELETE"])
@jwt_required()
def delete_project(project_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        if user_role not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can delete projects"}), 403

        project = Project.query.get_or_404(project_id)
        db.session.delete(project)
        db.session.commit()
        return jsonify({"message": "Project deleted"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500