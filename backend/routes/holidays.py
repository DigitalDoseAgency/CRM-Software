from flask import Blueprint, request, jsonify
from datetime import datetime
from flask_jwt_extended import jwt_required
# Assuming db is imported from your app setup
from extensions import db
from models.holidays import Holiday
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

holiday_bp = Blueprint('holiday', __name__)


@holiday_bp.route('/holidays', methods=['GET'])
@jwt_required()
def get_holidays():
    # Read access: any authenticated user (admin, hr, manager, employee).
    try:
        holidays = Holiday.query.all()
        result = [
            {
                "id": h.id,
                "title": h.name,
                "date": h.date.strftime('%Y-%m-%d')
            } for h in holidays
        ]
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@holiday_bp.route('/holidays', methods=['POST'])
@jwt_required()
def add_holiday():
    # Write access: admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        data = request.json
        name = data.get('name')
        date_str = data.get('date')  # Format: YYYY-MM-DD

        if not name or not date_str:
            return jsonify({"error": "Name and date are required"}), 400

        new_holiday = Holiday(name=name, date=datetime.strptime(date_str, '%Y-%m-%d').date())
        db.session.add(new_holiday)
        db.session.commit()

        return jsonify({"message": "Holiday added successfully!"}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500