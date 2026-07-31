from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.leaves import Leave
from models.user import User
from datetime import datetime
from utils.permissions import get_current_user, get_role, can_access_record, apply_owner_scope, ADMIN_ROLES

leaves_bp = Blueprint("leaves", __name__)

# GET leaves - admin/hr see everyone's, manager sees their team's, employee sees only their own
@leaves_bp.route("/leaves", methods=["GET"])
@jwt_required()
def get_leaves():
    user, user_id = get_current_user()

    query = Leave.query.order_by(Leave.created_at.desc())
    query = apply_owner_scope(query, Leave, "user_id", user, user_id)

    leaves = query.all()
    return jsonify([l.to_dict() for l in leaves]), 200

# POST create a new leave request
@leaves_bp.route("/leaves", methods=["POST"])
@jwt_required()
def create_leave():
    try:
        user, user_id = get_current_user()
        role = get_role(user)
        data = request.get_json()

        if role in ADMIN_ROLES:
            # Admin/HR can file a leave on behalf of any employee, picked from the dropdown.
            employee_name = data.get("name")
            target_user = User.query.filter_by(fullname=employee_name).first()
            if not target_user:
                return jsonify({"error": f"Could not find an employee named {employee_name}"}), 404
        else:
            # Everyone else can only ever file a leave for themselves.
            # Previously this trusted whatever "name" the request body sent,
            # which meant any logged-in user could create a leave under
            # someone else's identity just by picking a different name.
            target_user = user

        new_leave = Leave(
            user_id=target_user.id,
            leave_date=data.get("date"),
            duration=data.get("duration"),
            leave_type=data.get("type"),
            is_paid=data.get("paid", True),
            status="Pending",  # new leave requests always start Pending, regardless of who files them
            reason=data.get("reason")
        )

        db.session.add(new_leave)
        db.session.commit()

        return jsonify({
            "message": "Leave created successfully",
            "id": new_leave.id
        }), 201

    except Exception as e:
        db.session.rollback()
        print(f"DATABASE ERROR: {str(e)}")
        return jsonify({"error": "Failed to create leave"}), 400

# PUT update an existing leave
@leaves_bp.route("/leaves/<int:leave_id>", methods=["PUT"])
@jwt_required()
def update_leave(leave_id):
    user, user_id = get_current_user()
    role = get_role(user)
    leave = Leave.query.get_or_404(leave_id)

    if not can_access_record(leave.user_id, user_id, role):
        return jsonify({"error": "Unauthorized"}), 403

    data = request.get_json()

    # Approving/rejecting is an admin/HR-only action - even the leave's own
    # owner cannot change its status. Editing other fields on your own
    # (still-pending) leave is fine.
    if "status" in data and data["status"] != leave.status and role not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can approve or reject a leave request"}), 403

    if "leave_date" in data:
        try:
            leave.leave_date = datetime.strptime(data["leave_date"], "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 400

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
    user, user_id = get_current_user()
    leave = Leave.query.get_or_404(leave_id)

    if not can_access_record(leave.user_id, user_id, get_role(user)):
        return jsonify({"error": "Unauthorized"}), 403

    db.session.delete(leave)
    db.session.commit()
    return jsonify({"message": "Leave deleted"}), 200

# BULK DELETE (Useful for the toolbar checkboxes)
@leaves_bp.route("/leaves/bulk-delete", methods=["POST"])
@jwt_required()
def bulk_delete_leaves():
    user, user_id = get_current_user()
    role = get_role(user)
    data = request.get_json()
    leave_ids = data.get("ids", [])

    if not leave_ids:
        return jsonify({"error": "No IDs provided"}), 400

    query = Leave.query.filter(Leave.id.in_(leave_ids))
    if role not in ADMIN_ROLES:
        # Non-admins can only bulk-delete their own leaves, even if other
        # ids were included in the request.
        query = query.filter(Leave.user_id == str(user_id))

    matched_ids = [l.id for l in query.all()]
    Leave.query.filter(Leave.id.in_(matched_ids)).delete(synchronize_session=False)
    db.session.commit()

    skipped = len(leave_ids) - len(matched_ids)
    message = f"{len(matched_ids)} leaves deleted"
    if skipped:
        message += f", {skipped} skipped (not permitted)"

    return jsonify({"message": message}), 200

@leaves_bp.route("/leaves/my-summary", methods=["GET"])
@jwt_required()
def get_my_leave_summary():
    # Always about the logged-in user - no scoping change needed here.
    user, current_user_id = get_current_user()

    if not user:
        return jsonify({"error": "User not found"}), 404

    taken_leaves = Leave.query.filter_by(user_id=user.id, status='Approved').all()

    taken_counts = {"Casual": 0, "Sick": 0, "Earned": 0}

    for leave in taken_leaves:
        amount = 1 if leave.duration == 'Full Day' else 0.5
        if leave.leave_type in taken_counts:
            taken_counts[leave.leave_type] += amount
        else:
            taken_counts[leave.leave_type] = amount

    base_quotas = {
        "Casual": {"total": 10},
        "Sick": {"total": 10},
        "Earned": {"total": 10}
    }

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

    return jsonify({
        "profile": {
            "name": user.fullname,
            "role": getattr(user, 'role', 'Employee'),
            "department": getattr(user, 'department', 'General'),
            "totalRemaining": total_remaining_overall
        },
        "quotas": quotas_response
    }), 200

@leaves_bp.route("/leaves/my-history", methods=["GET"])
@jwt_required()
def get_my_history():
    # Always about the logged-in user - no scoping change needed here.
    user, user_id = get_current_user()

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