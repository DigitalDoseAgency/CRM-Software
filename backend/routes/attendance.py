from flask import Blueprint, request, jsonify
from datetime import datetime

from flask_jwt_extended import jwt_required
from models.attendance import Attendance
from models.user import User
from extensions import db
try:
    from utils.permissions import get_current_user, get_role, can_view_employee_profile, ADMIN_ROLES
except ModuleNotFoundError:
    from backend.utils.permissions import get_current_user, get_role, can_view_employee_profile, ADMIN_ROLES

attendance_bp = Blueprint('attendance_bp', __name__)

def auto_mark_attendance(user_id):
    now = datetime.now()
    today_date = now.strftime("%Y-%m-%d")

    # 1. Check if they already logged in today (we only want to mark them once!)
    existing_record = Attendance.query.filter_by(user_id=user_id, date=today_date).first()
    if existing_record:
        return  # Do nothing, they are already marked for today

    # 2. The 10:00 AM Rule
    status = "Late" if now.hour >= 10 else "Present"

    # 3. Save to database
    new_attendance = Attendance(
        user_id=user_id,
        date=today_date,
        status=status,
        time_logged=now.strftime("%H:%M:%S")
    )
    
    db.session.add(new_attendance)
    db.session.commit()

@attendance_bp.route("/attendance/mark", methods=["POST"])
@jwt_required() 
def mark_user_attendance():
    current_user, current_user_id = get_current_user()
    data = request.get_json()
    user_id = data.get("user_id")

    # Previously ANY logged-in user could mark attendance for ANY user_id
    # with no check at all. Now: only admin/hr, or the person marking
    # their own attendance.
    if not can_view_employee_profile(user_id, current_user_id, get_role(current_user)):
        return jsonify({"error": "Unauthorized"}), 403

    # 1. Get the current exact time on the server
    now = datetime.now()
    today_date = now.strftime("%Y-%m-%d")

    # 2. Prevent marking twice in one day
    existing_record = Attendance.query.filter_by(user_id=user_id, date=today_date).first()
    if existing_record:
        return jsonify({"error": "Attendance already marked for today."}), 400
    
    # If the hour is 10 or greater (10:00, 11:00, 14:00, etc.), they are Late.
    if now.hour >= 10:
        status = "Late"
    else:
        status = "Present"

    # 4. Save to Database
    new_attendance = Attendance(
        user_id=user_id,
        date=today_date,
        status=status,
        time_logged=now.strftime("%H:%M:%S")
    )
    
    db.session.add(new_attendance)
    db.session.commit()

    return jsonify({"message": "Attendance marked successfully!", "status": status}), 201

@attendance_bp.route("/attendance/history", methods=["POST"])
@jwt_required()
def get_user_attendance():
    current_user, current_user_id = get_current_user()
    data = request.get_json()
    target_id = data.get("target_employee_id")

    # Previously ANY logged-in user could pull ANY employee's attendance
    # history just by passing their id in the request body. Now: only
    # admin/hr, or the employee viewing their own record.
    if not can_view_employee_profile(target_id, current_user_id, get_role(current_user)):
        return jsonify({"error": "Unauthorized"}), 403

    year = str(data.get("year"))
    month = str(data.get("month")).zfill(2)

    search_pattern = f"{year}-{month}-%"
    records = Attendance.query.filter(
        Attendance.user_id == target_id,
        Attendance.date.like(search_pattern)
    ).all()

    return jsonify([record.to_dict() for record in records]), 200

@attendance_bp.route("/attendance/all", methods=["GET"])
@jwt_required()
def get_all_attendance():
    # Company-wide attendance view - admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    records = db.session.query(Attendance, User).join(User, Attendance.user_id == User.id).order_by(Attendance.date.desc()).all()
    
    result = []
    for attendance, user in records:
        result.append({
            "id": attendance.id,
            "employee_id": user.id,
            "employee_name": user.fullname or user.username,
            "date": attendance.date, # Ensure this is a string like 'YYYY-MM-DD'
            "status": attendance.status,
        })
        
    return jsonify(result), 200