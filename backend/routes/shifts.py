from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from models.shifts import Shift
from models.user import User 
from extensions import db

shifts_bp = Blueprint("shifts", __name__)

@shifts_bp.route("/shifts", methods=["GET"])
@jwt_required()
def get_shifts():
    # Using outerjoin to ensure we get all shifts, even if a user is not found
    results = db.session.query(Shift, User.fullname).outerjoin(User, Shift.employee_id == User.id).all()
    
    shifts_data = []
    for shift, name in results:
        shift_dict = shift.to_dict()
        # If name is None, this clearly identifies the missing link
        shift_dict["employee_name"] = name if name else "No Name Found"
        shifts_data.append(shift_dict)
        
    return jsonify(shifts_data), 200