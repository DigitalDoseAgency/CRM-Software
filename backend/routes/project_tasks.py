from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.project_task import ProjectTask
from models.project import Project
from models.user import User
from datetime import datetime
from utils.activity_logger import log_activity, log_field_changes
from utils.permissions import ADMIN_ROLES

project_tasks_bp = Blueprint("project_tasks", __name__)


def _norm(v):
    return (v or "").strip().lower()


def _can_access_task(task, current_user, user_id):
    """Read-access check used for GET routes only. A task is viewable if
    you created it, OR if you're the assignee (matched by name, since
    `assignee` is a free-text field with no FK back to users.id - same
    situation as Sales Targets/Campaigns). Write operations (create/
    update/delete) are gated separately below to admin/HR."""
    if not task:
        return False

    user_role = str(getattr(current_user, "role", "employee")).lower()
    if user_role in ADMIN_ROLES:
        return True

    if str(task.user_id) == str(user_id):
        return True

    fullname = _norm(getattr(current_user, "fullname", None))
    username = _norm(getattr(current_user, "username", None))
    assignee = _norm(task.assignee)

    if assignee and (assignee == fullname or assignee == username):
        return True

    return False


def _parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


def _parse_list_field(value):
    if value is None:
        return ""
    if isinstance(value, list):
        return ", ".join(str(v).strip() for v in value if str(v).strip())
    return str(value).strip()


def _parse_float(value):
    if value in (None, ""):
        return None
    try:
        return float(value)
    except (ValueError, TypeError):
        return None


@project_tasks_bp.route("/project-tasks", methods=["GET"])
@jwt_required()
def get_project_tasks():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)

        all_tasks = ProjectTask.query.order_by(ProjectTask.created_at.desc()).all()
        accessible = [t.to_dict() for t in all_tasks if _can_access_task(t, current_user, user_id)]

        return jsonify(accessible), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch project tasks: {str(e)}"}), 500


@project_tasks_bp.route("/project-tasks/<int:task_id>", methods=["GET"])
@jwt_required()
def get_project_task(task_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)

        task = ProjectTask.query.get_or_404(task_id)
        if not _can_access_task(task, current_user, user_id):
            return jsonify({"error": "Unauthorized"}), 403

        return jsonify(task.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@project_tasks_bp.route("/project-tasks", methods=["POST"])
@jwt_required()
def create_project_task():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Only admin/HR can create project tasks - everyone else is view-only.
        if user_role not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can create project tasks"}), 403

        data = request.get_json()

        if not data.get("name"):
            return jsonify({"error": "Name is required"}), 400
        if not data.get("project_id"):
            return jsonify({"error": "Project is required"}), 400

        project = Project.query.get(data.get("project_id"))
        if not project:
            return jsonify({"error": "Selected project does not exist"}), 400

        owner_default = getattr(current_user, "fullname", None) or getattr(current_user, "username", None)

        task = ProjectTask(
            user_id         = user_id,
            project_id      = data.get("project_id"),
            name            = data.get("name", "").strip(),
            stage           = (data.get("stage") or "To Do").strip(),
            group_name      = (data.get("group_name") or "").strip(),
            priority        = (data.get("priority") or "Normal").strip(),
            team_id         = data.get("team_id") or None,
            date_start      = _parse_date(data.get("date_start")),
            date_end        = _parse_date(data.get("date_end")),
            dependent_on_id = data.get("dependent_on_id") or None,
            hours           = _parse_float(data.get("hours")),
            assignee        = (data.get("assignee") or "").strip(),
            owner           = (data.get("owner") or owner_default or "").strip(),
            collaborators   = _parse_list_field(data.get("collaborators")),
            description     = (data.get("description") or "").strip(),
            created_by      = owner_default,
        )
        db.session.add(task)
        db.session.commit()

        log_activity(
            actor_id=user_id,
            actor_name=owner_default,
            action="created",
            entity_type="ProjectTask",
            entity_id=task.id,
            entity_name=task.name,
            related_type="Project",
            related_name=project.name,
        )

        return jsonify(task.to_dict()), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@project_tasks_bp.route("/project-tasks/<int:task_id>", methods=["PUT"])
@jwt_required()
def update_project_task(task_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        # Editing (including "Mark Complete") is admin/HR only now.
        if user_role not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can edit project tasks"}), 403

        task = ProjectTask.query.get_or_404(task_id)

        data = request.get_json()

        changes = []
        if "stage" in data and data["stage"] != task.stage:
            changes.append(("stage", task.stage, data["stage"]))
        if "priority" in data and data["priority"] != task.priority:
            changes.append(("priority", task.priority, data["priority"]))
        if "assignee" in data and data["assignee"] != task.assignee:
            changes.append(("assignee", task.assignee, data["assignee"]))
        if "hours" in data:
            new_hours = _parse_float(data["hours"])
            if new_hours != task.hours:
                changes.append(("hours", task.hours, new_hours))

        if data.get("project_id"):
            task.project_id = data["project_id"]
        if "name" in data:
            task.name = data["name"]
        if "stage" in data:
            task.stage = data["stage"]
        if "group_name" in data:
            task.group_name = data["group_name"]
        if "priority" in data:
            task.priority = data["priority"]
        if "team_id" in data:
            task.team_id = data["team_id"] or None
        if "date_start" in data:
            task.date_start = _parse_date(data["date_start"])
        if "date_end" in data:
            task.date_end = _parse_date(data["date_end"])
        if "dependent_on_id" in data:
            task.dependent_on_id = data["dependent_on_id"] or None
        if "hours" in data:
            task.hours = _parse_float(data["hours"])
        if "assignee" in data:
            task.assignee = data["assignee"]
        if "owner" in data:
            task.owner = data["owner"]
        if "collaborators" in data:
            task.collaborators = _parse_list_field(data["collaborators"])
        if "description" in data:
            task.description = data["description"]

        db.session.commit()

        actor_name = getattr(current_user, "fullname", None) or getattr(current_user, "username", None)
        log_field_changes(user_id, actor_name, "ProjectTask", task.id, task.name, changes)

        return jsonify(task.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@project_tasks_bp.route("/project-tasks/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_project_task(task_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        if user_role not in ADMIN_ROLES:
            return jsonify({"error": "Only admin or HR can delete project tasks"}), 403

        task = ProjectTask.query.get_or_404(task_id)

        task_name = task.name
        db.session.delete(task)
        db.session.commit()

        actor_name = getattr(current_user, "fullname", None) or getattr(current_user, "username", None)
        log_activity(
            actor_id=user_id,
            actor_name=actor_name,
            action="deleted",
            entity_type="ProjectTask",
            entity_id=task_id,
            entity_name=task_name,
        )

        return jsonify({"message": "Project task deleted"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500