from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from models.shifts import Shift
from models.user import User
from extensions import db
from utils.permissions import get_current_user, apply_owner_scope

shifts_bp = Blueprint("shifts", __name__)

@shifts_bp.route("/shifts", methods=["GET"])
@jwt_required()
def get_shifts():
    user, user_id = get_current_user()

    # Using outerjoin to ensure we get all shifts, even if a user is not found
    query = db.session.query(Shift, User.fullname).outerjoin(User, Shift.employee_id == User.id)

    # admin/hr -> all shifts, manager -> team's shifts, employee -> own shifts only
    query = apply_owner_scope(query, Shift, "employee_id", user, user_id)

    results = query.all()

    shifts_data = []
    for shift, name in results:
        shift_dict = shift.to_dict()
        # If name is None, this clearly identifies the missing link
        shift_dict["employee_name"] = name if name else "No Name Found"
        shifts_data.append(shift_dict)

    return jsonify(shifts_data), 200