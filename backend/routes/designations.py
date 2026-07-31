from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models.designations import Designation
from extensions import db
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

designations_bp = Blueprint("designations", __name__)


@designations_bp.route("/designations", methods=["GET"])
@jwt_required()
def get_designations():
    # Read access: any authenticated user (admin, hr, manager, employee).
    try:
        q = request.args.get("q", "")
        query = Designation.query
        if q:
            query = query.filter(Designation.name.ilike(f"%{q}%"))

        designations = query.all()
        return jsonify([d.to_dict() for d in designations]), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@designations_bp.route("/designations/<id>", methods=["GET"])
@jwt_required()
def get_single_designation(id):
    # The detail page itself is admin/hr only (list view stays open to
    # everyone - only the individual detail page is restricted).
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        designation = Designation.query.get(id)
        if not designation:
            return jsonify({"message": "Designation not found"}), 404
        return jsonify(designation.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@designations_bp.route("/designations", methods=["POST"])
@jwt_required()
def create_designation():
    # Write access: admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        data = request.get_json()
        new_d = Designation(
            id=str(db.session.execute(db.select(db.func.uuid_generate_v4())).scalar()),
            name=data.get("name"),
            parent_designation=data.get("parent_designation"),
            status=data.get("status", "Active")
        )
        db.session.add(new_d)
        db.session.commit()
        return jsonify(new_d.to_dict()), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@designations_bp.route("/designations/<id>", methods=["PUT"])
@jwt_required()
def update_designation(id):
    # Write access: admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        data = request.get_json()
        d = Designation.query.get(id)
        if not d:
            return jsonify({"message": "Not found"}), 404

        d.name = data.get("name", d.name)
        d.parent_designation = data.get("parent_designation", d.parent_designation)
        d.status = data.get("status", d.status)

        db.session.commit()
        return jsonify(d.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@designations_bp.route("/designations/<id>", methods=["DELETE"])
@jwt_required()
def delete_designation(id):
    # Write access: admin/hr only.
    current_user, current_user_id = get_current_user()
    if get_role(current_user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    try:
        d = Designation.query.get(id)
        if not d:
            return jsonify({"message": "Not found"}), 404
        db.session.delete(d)
        db.session.commit()
        return jsonify({"message": "Deleted"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500