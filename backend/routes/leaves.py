from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.leaves import Leave 
from models.user import User # Adjust import path based on your folder structure
from datetime import datetime

leaves_bp = Blueprint("leaves", __name__)

def _ensure_owner(leave, user_id):
    """Utility to check if the user owns the leave request."""
    return leave and str(leave.user_id) == str(user_id)

# GET all leaves for the logged-in user
@leaves_bp.route("/leaves", methods=["GET"])
@jwt_required()
def get_leaves():
    user_id = get_jwt_identity()
    leaves = Leave.query.order_by(Leave.created_at.desc()).all()
    return jsonify([l.to_dict() for l in leaves]), 200

# POST create a new leave request
@leaves_bp.route("/leaves", methods=["POST"])
@jwt_required()
def create_leave():
    try:
        data = request.get_json()

        # 1. Look up the employee by name (sent from the dropdown)
        employee_name = data.get("name")
        user = User.query.filter_by(fullname=employee_name).first() # Adjust 'fullname' if needed

        if not user:
            return jsonify({"error": f"Could not find an employee named {employee_name}"}), 404

        # 2. Create the new Leave record
        new_leave = Leave(
            user_id=user.id,
            leave_date=data.get("date"),
            duration=data.get("duration"),
            leave_type=data.get("type"), 
            is_paid=data.get("paid", True),
            status=data.get("status", "Pending"),
            reason=data.get("reason")  # 🌟 GRABBING THE REASON FROM REACT!
        )

        # 3. Save to the database
        db.session.add(new_leave)
        db.session.commit()

        return jsonify({
            "message": "Leave created successfully", 
            "id": new_leave.id
        }), 201

    except Exception as e:
        db.session.rollback()
        print(f"DATABASE ERROR: {str(e)}") # Prints the exact error in your Python terminal
        return jsonify({"error": "Failed to create leave"}), 400

# PUT update an existing leave
@leaves_bp.route("/leaves/<int:leave_id>", methods=["PUT"])
@jwt_required()
def update_leave(leave_id):
    user_id = get_jwt_identity()
    leave = Leave.query.get_or_404(leave_id)
    
    if not _ensure_owner(leave, user_id):
        return jsonify({"error": "Unauthorized"}), 403
        
    data = request.get_json()

    # Special handling for updating the date
    if "leave_date" in data:
        try:
            leave.leave_date = datetime.strptime(data["leave_date"], "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 400

    # Updateable standard fields
    fields = ["duration", "leave_type", "status", "is_paid"]

    for field in fields:
        if field in data:
            setattr(leave, field, data[field])

    db.session.commit()
    return jsonify(leave.to_dict()), 200

# DELETE a leave request
@leaves_bp.route("/leaves/<int:leave_id>", methods=["DELETE"])
@jwt_required()
def delete_leave(leave_id):
    user_id = get_jwt_identity()
    leave = Leave.query.get_or_404(leave_id)
    
    if not _ensure_owner(leave, user_id):
        return jsonify({"error": "Unauthorized"}), 403
        
    db.session.delete(leave)
    db.session.commit()
    return jsonify({"message": "Leave deleted"}), 200

# BULK DELETE (Useful for the toolbar checkboxes)
@leaves_bp.route("/leaves/bulk-delete", methods=["POST"])
@jwt_required()
def bulk_delete_leaves():
    user_id = get_jwt_identity()
    data = request.get_json()
    leave_ids = data.get("ids", [])

    if not leave_ids:
        return jsonify({"error": "No IDs provided"}), 400

    Leave.query.filter(Leave.id.in_(leave_ids), Leave.user_id == user_id).delete(synchronize_session=False)
    db.session.commit()
    
    return jsonify({"message": f"{len(leave_ids)} leaves deleted"}), 200

@leaves_bp.route("/leaves/my-summary", methods=["GET"])
@jwt_required()
def get_my_leave_summary():
    # 1. Get the logged-in user
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    
    if not user:
        return jsonify({"error": "User not found"}), 404

    # 2. Get all APPROVED leaves for this specific user to calculate what they have taken
    taken_leaves = Leave.query.filter_by(user_id=user.id, status='Approved').all()

    # Calculate taken by type (Assuming duration 'Full Day' = 1, 'Half Day' = 0.5)
    taken_counts = {"Casual": 0, "Sick": 0, "Earned": 0}
    
    for leave in taken_leaves:
        amount = 1 if leave.duration == 'Full Day' else 0.5
        if leave.leave_type in taken_counts:
            taken_counts[leave.leave_type] += amount
        else:
            taken_counts[leave.leave_type] = amount # Catch-all for new types

    # 3. Define the base quota rules (You can change these based on your company policy)
    base_quotas = {
        "Casual": {"total": 10},
        "Sick": {"total": 10},
        "Earned": {"total": 10}
    }

    # 4. Build the Quota Array for React
    quotas_response = []
    total_remaining_overall = 0

    for l_type, policy in base_quotas.items():
        taken = taken_counts.get(l_type, 0)
        remaining = policy["total"] - taken
        total_remaining_overall += remaining

        quotas_response.append({
            "type": l_type,
            "total": policy["total"],
            "limit": "--", 
            "taken": taken,
            "remaining": remaining,
            "over": 0 if remaining >= 0 else abs(remaining),
            "unused": remaining if remaining > 0 else 0
        })

    # 5. Send it all back
    return jsonify({
        "profile": {
            "name": user.fullname, # Or user.name depending on your db
            "role": getattr(user, 'role', 'Employee'),
            "department": getattr(user, 'department', 'General'),
            "totalRemaining": total_remaining_overall
        },
        "quotas": quotas_response
    }), 200

@leaves_bp.route("/leaves/my-history", methods=["GET"])
@jwt_required()
def get_my_history():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    # Get all leaves for this user
    leaves = Leave.query.filter_by(user_id=user_id).all()
    
    return jsonify([{
        "employee_name": user.fullname,
        "date": l.leave_date,
        "duration": l.duration,
        "status": l.status,
        "leave_type": l.leave_type,
        "paid": l.is_paid,
        "reason": l.reason,
    } for l in leaves]), 200