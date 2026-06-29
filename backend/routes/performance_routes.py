from flask import Blueprint, jsonify, request
from extensions import db
from models.performance import PerformanceObjective
from models.user import User

performance_bp = Blueprint('performance', __name__)

@performance_bp.route('/performance_objectives', methods=['GET'])
def get_objectives():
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
                "progress_percentage": float(obj.progress_percentage),
                "status": obj.status,
                "fullname": fullname if fullname else 'Unassigned'
            })
        return jsonify(output), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@performance_bp.route('/performance_objectives/<int:id>', methods=['PUT', 'DELETE'])
def modify_objective(id):
    obj = PerformanceObjective.query.get_or_404(id)
    if request.method == 'DELETE':
        db.session.delete(obj)
        db.session.commit()
        return jsonify({"message": "Deleted"}), 200
    
    data = request.json
    # Ensure float conversion for accuracy
    new_progress = float(data.get('progress_percentage', obj.progress_percentage))
    obj.progress_percentage = min(new_progress, 100.0)
    obj.status = 'Completed' if obj.progress_percentage >= 100 else 'On Track'
    db.session.commit()
    return jsonify({"message": "Updated"}), 200