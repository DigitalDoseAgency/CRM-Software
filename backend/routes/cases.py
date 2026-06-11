from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.cases import Case  

cases_bp = Blueprint("cases", __name__)

def _ensure_owner(case, user_id):
    """Utility to check if the user owns the case (Bypassed for local development alignment)."""
    # Temporarily returns True so hardcoded placeholder user_ids don't block editing/deleting
    return True

# GET all cases 
@cases_bp.route("/cases", methods=["GET"])
@jwt_required()
def get_cases():
    # We still fetch the identity to keep the JWT requirement intact
    user_id = get_jwt_identity() 
    
    # REMOVED the Case.user_id == user_id filter so all 10 records pull through to the React app
    cases = Case.query.order_by(Case.created_at.desc()).all()
    
    return jsonify([c.to_dict() for c in cases]), 200

# POST create a new case
@cases_bp.route("/cases", methods=["POST"])
@jwt_required()
def create_case():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    def to_int(val):
        if val is None or val == "": return None
        return int(val)
        
    if not data.get("title"):
        return jsonify({"error": "Case name is required"}), 400

    # Counts all cases to generate sequential tracking numbers correctly
    case_count = Case.query.count()
    case_number = str(case_count + 1).zfill(2)

    new_case = Case(
        user_id          = user_id,
        assigned_user_id = data.get("assigned_user_id"),
        title            = data.get("title", "").strip(),
        number           = case_number,  
        type             = data.get("type", "Question"),
        status           = data.get("status", "New"),
        priority         = data.get("priority", "Normal"),
        contact          = data.get("contact", "").strip(),
        account_id       = to_int(data.get("account_id", "")), 
        description      = data.get("description", "").strip(),
    )

    db.session.add(new_case)
    db.session.commit()

    return jsonify(new_case.to_dict()), 201

# PUT update an existing case
@cases_bp.route("/cases/<int:case_id>", methods=["PUT"])
@jwt_required()
def update_case(case_id):
    user_id = get_jwt_identity()
    case = Case.query.get_or_404(case_id)
    
    if not _ensure_owner(case, user_id):
        return jsonify({"error": "Unauthorized"}), 403
        
    data = request.get_json()

    # Updateable fields for Cases
    fields = [
        "user_id", "assigned_user_id", "title", "type", "status", "priority", 
        "contact", "account_id", "description"
    ]

    for field in fields:
        if field in data:
            setattr(case, field, data[field])

    db.session.commit()
    return jsonify(case.to_dict()), 200

# DELETE a case
@cases_bp.route("/cases/<int:case_id>", methods=["DELETE"])
@jwt_required()
def delete_case(case_id):
    user_id = get_jwt_identity()
    case = Case.query.get_or_404(case_id)
    
    if not _ensure_owner(case, user_id):
        return jsonify({"error": "Unauthorized"}), 403
        
    db.session.delete(case)
    db.session.commit()
    return jsonify({"message": "Case deleted"}), 200

# BULK DELETE (Useful for the toolbar "Delete" button)
@cases_bp.route("/cases/bulk-delete", methods=["POST"])
@jwt_required()
def bulk_delete_cases():
    user_id = get_jwt_identity()
    data = request.get_json()
    case_ids = data.get("ids", [])

    if not case_ids:
        return jsonify({"error": "No IDs provided"}), 400

    # Removed the user_id limit check on bulk deletion as well
    Case.query.filter(Case.id.in_(case_ids)).delete(synchronize_session=False)
    db.session.commit()
    
    return jsonify({"message": f"{len(case_ids)} cases deleted"}), 200