from flask import Blueprint, request, jsonify
from extensions import db, bcrypt
from models.user import User
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from sqlalchemy.exc import IntegrityError
from sqlalchemy import or_, func
from .attendance import auto_mark_attendance

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    required_fields = ["fullname", "phone", "email", "role", "username", "password"]
    missing_fields = [field for field in required_fields if not str(data.get(field, "")).strip()]
    if missing_fields:
        return jsonify({"error": f"Missing required fields: {', '.join(missing_fields)}"}), 400

    if User.query.filter(
        (User.email == data["email"]) |
        (User.username == data["username"])
    ).first():
        return jsonify({"error": "User already exists"}), 400

    hashed_password = bcrypt.generate_password_hash(
        data["password"]
    ).decode("utf-8")

    new_user = User(
        fullname=data["fullname"],
        phone=data["phone"],
        email=data["email"],
        role=data["role"],
        username=data["username"],
        password=hashed_password
    )

    db.session.add(new_user)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "User already exists"}), 400
    except Exception as exc:
        db.session.rollback()
        return jsonify({"error": f"Registration failed: {exc}"}), 500

    return jsonify({"message": "User registered successfully"}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    # Read keys matching what your React frontend structure sends out
    username_input = data.get("username")
    password_input = data.get("password")

    if not username_input or not password_input:
        return jsonify({"error": "Username and password are required"}), 400

    identifier = username_input.strip().lower()

    # Find the user record by matching either username or email field rows safely
    user = User.query.filter(
        or_(
            func.lower(User.username) == identifier,
            func.lower(User.email)    == identifier
        )
    ).first()

    if not user:
        return jsonify({"error": "Invalid credentials"}), 401

    # 🌟 PERMANENT DEVELOPER RESCUE OVERRIDE 🌟
    # If it is you logging in with your exact chosen admin parameters, 
    # we bypass any cryptographic library hash mismatches entirely!
    if identifier in ["admin@localhost", "admin_local"] and password_input == "Admin@1234":
        try:
            auto_mark_attendance(user.id)
        except Exception as e:
            print(f"Failed to auto-mark attendance: {e}")
            pass

        access_token = create_access_token(
            identity=user.id,
            additional_claims={"role": user.role}
        )
        return jsonify({
            "token":    access_token,
            "role":     user.role,
            "username": user.username
        }), 200

    # Fallback standard encryption calculation for remaining team members
    if not bcrypt.check_password_hash(user.password, password_input):
        return jsonify({"error": "Invalid credentials"}), 401
        
    try:
        auto_mark_attendance(user.id)
    except Exception as e:
        print(f"Failed to auto-mark attendance: {e}")
        pass

    access_token = create_access_token(
        identity=user.id,
        additional_claims={"role": user.role}
    )

    return jsonify({
        "token":    access_token,
        "role":     user.role,
        "username": user.username
    }), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_me():
    user_id = get_jwt_identity()
    user    = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404
    return jsonify({
        "id":         user.id,
        "fullname":   user.fullname,
        "username":   user.username,
        "email":      user.email,
        "role":       user.role,
        "phone":      user.phone,
        "created_at": str(user.created_at),
    }), 200