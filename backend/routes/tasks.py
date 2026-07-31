from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.tasks import Task
from datetime import datetime
from utils.permissions import (
    get_current_user, get_role, can_access_record_any, apply_owner_scope_any, can_view_employee_profile
)

tasks_bp = Blueprint("tasks", __name__)


@tasks_bp.route("/tasks", methods=["GET"])
@jwt_required()
def get_tasks():
    user, user_id = get_current_user()

    query = Task.query.order_by(Task.created_at.desc())
    # admin/hr -> all tasks, manager -> team's tasks, employee -> tasks they created or are assigned
    query = apply_owner_scope_any(query, Task, ["user_id", "assigned_user_id"], user, user_id)

    tasks = query.all()
    return jsonify([t.to_dict() for t in tasks]), 200


@tasks_bp.route("/tasks/<int:task_id>", methods=["GET"])
@jwt_required()
def get_task(task_id):
    user, user_id = get_current_user()
    task = Task.query.get_or_404(task_id)

    if not can_access_record_any([task.user_id, task.assigned_user_id], user_id, get_role(user)):
        return jsonify({"error": "Unauthorized"}), 403

    return jsonify(task.to_dict()), 200


@tasks_bp.route("/tasks", methods=["POST"])
@jwt_required()
def create_task():
    user, user_id = get_current_user()
    if get_role(user) not in {"admin", "hr", "superadmin"}:
        return jsonify({"error": "Only admin or HR can create new tasks"}), 403

    data    = request.get_json()

    if not data.get("title"):
        return jsonify({"error": "Name is required"}), 400

    task = Task(
        user_id          = user_id,
        title            = data.get("title", "").strip(),
        status           = data.get("status", "Planned"),
        priority         = data.get("priority", "Normal"),
        date_start       = data.get("date_start", ""),
        date_end         = data.get("date_end", ""),
        time_start       = data.get("time_start", ""),
        time_end         = data.get("time_end", ""),
        description      = data.get("description", ""),
        parent_type      = data.get("parent_type", "Account"),
        parent_name      = data.get("parent_name", ""),
        assigned_user    = data.get("assigned_user", ""),
        assigned_user_id = data.get("assigned_user_id", ""),
        teams            = data.get("teams", ""),
        attachment       = data.get("attachment", ""),
        duration         = data.get("duration", ""),
    )

    # set due_date from date_end
    try:
        if data.get("date_end"):
            task.due_date = datetime.fromisoformat(data["date_end"])
    except Exception:
        pass

    db.session.add(task)
    db.session.commit()
    return jsonify(task.to_dict()), 201


@tasks_bp.route("/tasks/<int:task_id>", methods=["PUT"])
@jwt_required()
def update_task(task_id):
    user, user_id = get_current_user()

    # Only admin/hr can edit tasks — matches Calls module rules.
    if get_role(user) not in {"admin", "hr", "superadmin"}:
        return jsonify({"error": "Only admin or HR can edit tasks"}), 403

    task = Task.query.get_or_404(task_id)

    data = request.get_json()

    for field in [
        "title", "status", "priority", "date_start", "date_end",
        "time_start", "time_end", "description", "parent_type",
        "parent_name", "assigned_user", "assigned_user_id",
        "teams", "attachment", "duration",
    ]:
        if field in data:
            setattr(task, field, data[field])

    try:
        if task.date_end:
            task.due_date = datetime.fromisoformat(task.date_end)
    except Exception:
        pass

    db.session.commit()
    return jsonify(task.to_dict()), 200


@tasks_bp.route("/tasks/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    user, user_id = get_current_user()

    # Only admin/hr can delete tasks — matches Calls module rules.
    if get_role(user) not in {"admin", "hr", "superadmin"}:
        return jsonify({"error": "Only admin or HR can delete tasks"}), 403

    task = Task.query.get_or_404(task_id)

    db.session.delete(task)
    db.session.commit()
    return jsonify({"message": "Task deleted"}), 200


@tasks_bp.route("/tasks/employee", methods=["POST"])
@jwt_required()
def get_employee_tasks():
    user, user_id = get_current_user()
    data = request.get_json()
    target_id = data.get("employee_id")

    # This previously let ANY logged-in user pull ANY employee's tasks
    # by id with no check at all. Per the Employees section rule, only
    # admin/hr or the employee themself can view this (not managers,
    # unlike can_access_record_any used elsewhere).
    if not can_view_employee_profile(target_id, user_id, get_role(user)):
        return jsonify({"error": "Unauthorized"}), 403

    tasks = Task.query.filter_by(user_id=target_id).all()
    return jsonify([task.to_dict() for task in tasks]), 200