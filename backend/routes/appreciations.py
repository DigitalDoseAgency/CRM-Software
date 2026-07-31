from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models.appreciations import Appreciation
from extensions import db
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

appreciations_bp = Blueprint('appreciations', __name__)


@appreciations_bp.route('/', methods=['GET'])
@jwt_required()
def get_appreciations():
    # Read access: any authenticated user.
    appreciations = Appreciation.query.order_by(Appreciation.date.desc()).all()
    return jsonify([app.to_dict() for app in appreciations])


@appreciations_bp.route('/', methods=['POST'])
@jwt_required()
def create_appreciation():
    # Write access: admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        data = request.get_json()

        new_appreciation = Appreciation(
            employee_id=data.get("employee_id"),
            employee_name=data.get("employee_name"),
            role=data.get("role"),
            award_name=data.get("award_name"),
            date=data.get("date"),
            avatar=data.get("avatar")
        )
        db.session.add(new_appreciation)
        db.session.commit()
        return jsonify(new_appreciation.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@appreciations_bp.route('/<id>', methods=['PUT'])
@jwt_required()
def update_appreciation(id):
    # Write access: admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        data = request.get_json()
        item = Appreciation.query.get(id)
        if not item:
            return jsonify({"message": "Not found"}), 404

        item.employee_id = data.get("employee_id", item.employee_id)
        item.employee_name = data.get("employee_name", item.employee_name)
        item.role = data.get("role", item.role)
        item.award_name = data.get("award_name", item.award_name)
        item.date = data.get("date", item.date)
        item.avatar = data.get("avatar", item.avatar)

        db.session.commit()
        return jsonify(item.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@appreciations_bp.route('/<id>', methods=['DELETE'])
@jwt_required()
def delete_appreciation(id):
    # Write access: admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        item = Appreciation.query.get(id)
        if not item:
            return jsonify({"message": "Not found"}), 404
        db.session.delete(item)
        db.session.commit()
        return jsonify({"message": "Deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500