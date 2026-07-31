from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from models.leaves import Leave
from extensions import db, bcrypt
from models.user import User
from models.account import Account
from models.team import Team
from sqlalchemy import or_
from utils.permissions import get_current_user, get_role, can_view_employee_profile, ADMIN_ROLES

users_bp = Blueprint("users", __name__)


def _teams_for_user(user_id):
    """Return (teams_list, default_team_name, roles_list) for a given user id,
    derived from each team's members/positions JSON columns."""
    teams = Team.query.order_by(Team.name).all()
    matched = []
    roles = []
    for t in teams:
        members = t.members or []
        if user_id in members:
            position = (t.positions or {}).get(user_id)
            matched.append({"id": t.id, "name": t.name, "position": position})
            if position:
                roles.append(position)
    default_team = matched[0]["name"] if matched else None
    return matched, default_team, roles


@users_bp.route("/users", methods=["GET"])
@jwt_required()
def get_users():
    account_id = request.args.get('account_id')
    if account_id:
        account = Account.query.get(account_id)
        if account and account.user_id:
            user = User.query.get(account.user_id)
            return jsonify([{
                    "id":        user.id,
                    "fullname":  user.fullname,
                    "username":  user.username,
                    "email":     user.email,
                    "role":      user.role,
                    "phone":     user.phone,
                    "is_active": user.is_active,
                    "created_at": str(user.created_at),
                    }]) if user else jsonify([])
        return jsonify([])

    # Full directory list, visible to everyone - only opening a specific
    # user's detail page is restricted (see get_user below).
    users = User.query.order_by(User.fullname).all()

    return jsonify([{
        "id":        u.id,
        "fullname":  u.fullname,
        "username":  u.username,
        "email":     u.email,
        "role":      u.role,
        "phone":     u.phone,
        "is_active": u.is_active,
        "created_at": str(u.created_at),
    } for u in users]), 200


@users_bp.route("/users/<user_id>", methods=["GET"])
@jwt_required()
def get_user(user_id):
    actor, actor_id = get_current_user()
    if get_role(actor) not in ADMIN_ROLES and str(user_id) != str(actor_id):
        return jsonify({"error": "Unauthorized"}), 403

    user = User.query.get_or_404(user_id)
    teams, default_team, roles = _teams_for_user(user.id)
    return jsonify({
        "id":          user.id,
        "fullname":    user.fullname,
        "username":    user.username,
        "email":       user.email,
        "role":        user.role,
        "phone":       user.phone,
        "title":       user.designation,
        "gender":      user.gender,
        "is_active":   user.is_active,
        "created_at":  str(user.created_at),
        "last_login":  user.last_login.isoformat() if user.last_login else None,
        "teams":       teams,
        "default_team": default_team,
        "roles":       roles,
    }), 200


@users_bp.route("/users", methods=["POST"])
@jwt_required()
def create_user():
    # update_user/delete_user were already locked to admin/hr - this one
    # was missed, meaning any logged-in user could currently create new
    # accounts (including admin accounts) via a raw POST request.
    actor, actor_id = get_current_user()
    if get_role(actor) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can create user accounts"}), 403

    data = request.get_json(silent=True) or {}

    if not data.get("username") or not data.get("fullname"):
        return jsonify({"error": "Username and full name are required"}), 400

    if not data.get("password"):
        return jsonify({"error": "Password is required"}), 400

    if User.query.filter(
        or_(User.email    == data.get("email"),
            User.username == data.get("username"))
    ).first():
        return jsonify({"error": "Username or email already exists"}), 400

    hashed = bcrypt.generate_password_hash(data["password"]).decode("utf-8")

    user = User(
        fullname    = data.get("fullname", "").strip(),
        username    = data.get("username", "").strip(),
        email       = data.get("email", "").strip(),
        phone       = data.get("phone", "").strip(),
        role        = data.get("role", "employee"),
        designation = data.get("title", "").strip() or None,
        gender      = data.get("gender") or None,
        is_active   = data.get("is_active", True),
        password    = hashed,
    )
    db.session.add(user)
    db.session.commit()

    return jsonify({
        "id":        user.id,
        "fullname":  user.fullname,
        "username":  user.username,
        "email":     user.email,
        "role":      user.role,
        "phone":     user.phone,
        "title":     user.designation,
        "gender":    user.gender,
        "is_active": user.is_active,
    }), 201


@users_bp.route("/users/<user_id>", methods=["PUT"])
@jwt_required()
def update_user(user_id):
    # This previously had NO permission check at all - any logged-in user
    # could change ANY other user's role (or any other field) via a raw
    # PUT request. Editing user accounts is now admin/HR only.
    actor, actor_id = get_current_user()
    if get_role(actor) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can edit user accounts"}), 403

    user = User.query.get_or_404(user_id)
    data = request.get_json()

    for field in ["fullname", "username", "email", "phone", "role", "gender"]:
        if field in data:
            setattr(user, field, data[field])

    if "title" in data:
        user.designation = data["title"]

    if "is_active" in data:
        user.is_active = bool(data["is_active"])

    if data.get("password"):
        user.password = bcrypt.generate_password_hash(
            data["password"]
        ).decode("utf-8")

    db.session.commit()
    return jsonify({"message": "User updated"}), 200


@users_bp.route("/users/<user_id>", methods=["DELETE"])
@jwt_required()
def delete_user(user_id):
    # Same fix as update_user - deleting accounts is admin/HR only now.
    actor, actor_id = get_current_user()
    if get_role(actor) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can delete user accounts"}), 403

    user = User.query.get_or_404(user_id)
    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": "User deleted"}), 200


@users_bp.route("/users/employees", methods=["GET"])
@jwt_required()
def get_employees():
    # Kept open to every logged-in user - other modules (assigning leads,
    # tasks, cases, leaves to a teammate) depend on this list for their
    # "assign to" dropdowns. Viewing someone's PRIVATE profile tabs
    # (attendance/documents/tasks/leave history) is locked down separately
    # below and in tasks.py/documents.py, not here.
    users = User.query.order_by(User.fullname).all()

    return jsonify([{
        "id":        u.id,
        "fullname":  u.fullname,
        "username":  u.username,
        "email":     u.email,
        "role":      u.role,
        "phone":     u.phone,
        "status":    "Active" if u.is_active else "Inactive",
        "created_at": str(u.created_at),
    } for u in users]), 200


@users_bp.route("/employees/profile", methods=["POST"])
@jwt_required()
def get_employee_profile():
    data = request.get_json()
    target_id = data.get("employee_id")

    current_user, current_user_id = get_current_user()

    # Previously checked `current_user.role != 'Admin'` (capital A), which
    # never matched your actual lowercase roles ("admin", "hr", etc.) -
    # meaning this check silently never worked. Fixed to use the shared
    # role helper, and now only admin/hr or the employee themself can view.
    if not can_view_employee_profile(target_id, current_user_id, get_role(current_user)):
        return jsonify({"error": "Unauthorized to view this profile."}), 403

    user = User.query.get(target_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    approved_leaves = Leave.query.filter_by(user_id=target_id, status='Approved').all()
    leaves_taken = sum(1 if l.duration == 'Full Day' else 0.5 for l in approved_leaves)

    return jsonify({
        "department": getattr(user, 'department', 'General'),
        "lastLogin": getattr(user, 'last_login', '--'),
        "about": getattr(user, 'about', 'Passionate team member.'),
        "reportingTeam": getattr(user, 'reporting_manager', '--'),
        "appreciations": ["📖", "✈️", "🎁"],
        "stats": {
            "openTasks": 0,
            "projects": 0,
            "hoursLogged": 0,
            "tickets": 0,
            "lateAttendance": 0,
            "leavesTaken": leaves_taken
        }
    }), 200