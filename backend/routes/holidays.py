from flask import Blueprint, request, jsonify
from datetime import datetime
# Assuming db is imported from your app setup
from extensions import db 
from models.holidays import Holiday

holiday_bp = Blueprint('holiday', __name__)

@holiday_bp.route('/holidays', methods=['GET'])
def get_holidays():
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
def add_holiday():
    try:
        data = request.json
        name = data.get('name')
        date_str = data.get('date') # Format: YYYY-MM-DD
        
        if not name or not date_str:
            return jsonify({"error": "Name and date are required"}), 400
            
        new_holiday = Holiday(name=name, date=datetime.strptime(date_str, '%Y-%m-%d').date())
        db.session.add(new_holiday)
        db.session.commit()
        
        return jsonify({"message": "Holiday added successfully!"}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500