from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from extensions import db
from models.performance import PerformanceObjective
from models.user import User
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

performance_bp = Blueprint('performance', __name__)


@performance_bp.route('/performance_objectives', methods=['GET'])
@jwt_required()
def get_objectives():
    # Read access is open to everyone logged in - only writes are restricted.
    try:
        results = db.session.query(PerformanceObjective, User.fullname)\
            .outerjoin(User, PerformanceObjective.owner_id == User.id)\
            .all()
        output = []
        for obj, fullname in results:
            output.append({
                "id": obj.id,
                "objective_name": obj.objective_name,
                "department": obj.department,
                "start_date": obj.start_date.strftime('%Y-%m-%d') if obj.start_date else None,
                "end_date": obj.end_date.strftime('%Y-%m-%d') if obj.end_date else None,
                "progress_percentage": float(obj.progress_percentage) if obj.progress_percentage is not None else 0,
                "status": obj.status,
                "fullname": fullname if fullname else 'Unassigned'
            })
        return jsonify(output), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@performance_bp.route('/performance_objectives', methods=['POST'])
@jwt_required()
def create_objective():
    # This route didn't exist before at all - the frontend's "Add Objective"
    # button was calling an endpoint that didn't exist. Admin/HR only.
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can create objectives"}), 403

    data = request.get_json() or {}

    if not data.get("objective_name") or not data.get("owner_id"):
        return jsonify({"error": "objective_name and owner_id are required"}), 400

    obj = PerformanceObjective(
        objective_name=data.get("objective_name"),
        owner_id=data.get("owner_id"),
        department=data.get("department"),
        start_date=data.get("start_date") or None,
        end_date=data.get("end_date") or None,
        progress_percentage=data.get("progress_percentage", 0),
        status=data.get("status", "On Track"),
    )
    db.session.add(obj)
    db.session.commit()

    return jsonify({"message": "Objective created", "id": obj.id}), 201


@performance_bp.route('/performance_objectives/<int:id>', methods=['PUT', 'DELETE'])
@jwt_required()
def modify_objective(id):
    # Editing progress and deleting objectives is admin/HR only - everyone
    # else gets read-only access via the GET route above.
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can modify objectives"}), 403

    obj = PerformanceObjective.query.get_or_404(id)
    if request.method == 'DELETE':
        db.session.delete(obj)
        db.session.commit()
        return jsonify({"message": "Deleted"}), 200

    data = request.json
    new_progress = float(data.get('progress_percentage', obj.progress_percentage))
    obj.progress_percentage = min(new_progress, 100.0)
    obj.status = 'Completed' if obj.progress_percentage >= 100 else 'On Track'
    db.session.commit()
    return jsonify({"message": "Updated"}), 200