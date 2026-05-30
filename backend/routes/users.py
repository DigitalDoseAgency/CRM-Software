from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required
from models.leaves import Leave
from extensions import db, bcrypt
from models.user import User
from models.account import Account 
from sqlalchemy import or_

users_bp = Blueprint("users", __name__)


@users_bp.route("/users", methods=["GET"])
@jwt_required()
def get_users():
    account_id = request.args.get('account_id')
    if account_id:
        account = Account.query.get(account_id)
        if account and account.user_id:
            user = User.query.get(account.user_id)
            return jsonify([{
                    "id":         user.id,
                    "fullname":   user.fullname,
                    "username":   user.username,
                    "email":      user.email,
                    "role":       user.role,
                    "phone":      user.phone,
                    "is_active":  True,
                    "created_at": str(user.created_at),
                    }]) if user else jsonify([])
        return jsonify([])
    
    users = User.query.order_by(User.fullname).all()
    return jsonify([{
        "id":         u.id,
        "fullname":   u.fullname,
        "username":   u.username,
        "email":      u.email,
        "role":       u.role,
        "phone":      u.phone,
        "is_active":  True,
        "created_at": str(u.created_at),
    } for u in users]), 200



@users_bp.route("/users/<user_id>", methods=["GET"])
@jwt_required()
def get_user(user_id):
    user = User.query.get_or_404(user_id)
    return jsonify({
        "id":         user.id,
        "fullname":   user.fullname,
        "username":   user.username,
        "email":      user.email,
        "role":       user.role,
        "phone":      user.phone,
        "is_active":  True,
        "created_at": str(user.created_at),
    }), 200


@users_bp.route("/users", methods=["POST"])
@jwt_required()
def create_user():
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
        fullname = data.get("fullname", "").strip(),
        username = data.get("username", "").strip(),
        email    = data.get("email", "").strip(),
        phone    = data.get("phone", "").strip(),
        role     = data.get("role", "employee"),
        password = hashed,
    )
    db.session.add(user)
    db.session.commit()

    return jsonify({
        "id":       user.id,
        "fullname": user.fullname,
        "username": user.username,
        "email":    user.email,
        "role":     user.role,
        "phone":    user.phone,
    }), 201


@users_bp.route("/users/<user_id>", methods=["PUT"])
@jwt_required()
def update_user(user_id):
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    for field in ["fullname", "username", "email", "phone", "role"]:
        if field in data:
            setattr(user, field, data[field])

    if data.get("password"):
        user.password = bcrypt.generate_password_hash(
            data["password"]
        ).decode("utf-8")

    db.session.commit()
    return jsonify({"message": "User updated"}), 200


@users_bp.route("/users/<user_id>", methods=["DELETE"])
@jwt_required()
def delete_user(user_id):
    user = User.query.get_or_404(user_id)
    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": "User deleted"}), 200

@users_bp.route("/users/employees", methods=["GET"])
@jwt_required()
def get_employees():
    # OPTION A: If you want ALL internal staff (Employees, Managers, Admins)
    # Just grab everyone who isn't a 'client' or 'customer'
    users = User.query.filter(User.role.ilike('employee')).order_by(User.fullname).all()

    return jsonify([{
        "id":         u.id,
        "fullname":   u.fullname,
        "username":   u.username,
        "email":      u.email,
        "role":       u.role,
        "phone":      u.phone,
        "status":     "Active", 
        "created_at": str(u.created_at),
    } for u in users]), 200
@users_bp.route("/employees/profile", methods=["POST"])
@jwt_required()
def get_employee_profile():
    # 1. Pull the ID from the hidden JSON body instead of the URL
    data = request.get_json()
    target_id = data.get("employee_id")

    # 2. Check Permissions! (Are they looking at their own profile, or are they an Admin?)
    current_user_id = get_jwt_identity()
    current_user = User.query.get(current_user_id)

    if str(current_user_id) != str(target_id) and current_user.role != 'Admin':
        return jsonify({"error": "Unauthorized to view this profile."}), 403

    # 3. Find the user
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