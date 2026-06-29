from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from models.appreciations import Appreciation

appreciations_bp = Blueprint('appreciations', __name__)

@appreciations_bp.route('/', methods=['GET'])
@jwt_required()
def get_appreciations():
    # Use the model to fetch all, ordered by date
    appreciations = Appreciation.query.order_by(Appreciation.date.desc()).all()
    return jsonify([app.to_dict() for app in appreciations])