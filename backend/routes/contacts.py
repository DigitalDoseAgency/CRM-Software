from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.contact import Contact
from models.account import Account
from models.user import User

contacts_bp = Blueprint("contacts", __name__)


def _can_access_contact(contact, user_id, user_role):
    """Bypasses isolation checks if the profile holds admin or hr rights"""
    if not contact:
        return False
    if str(user_role).lower() in ["admin", "hr", "superadmin"]:
        return True
    return str(contact.user_id) == str(user_id)


@contacts_bp.route("/contacts", methods=["GET"])
@contacts_bp.route("/contacts/my", methods=["GET"])
@jwt_required()
def get_contacts():
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        all_contacts = Contact.query.order_by(Contact.created_at.desc()).all()
        accessible_contacts = []

        for c in all_contacts:
            if _can_access_contact(c, user_id, user_role):
                accessible_contacts.append(c.to_dict())

        return jsonify(accessible_contacts), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch contacts: {str(e)}"}), 500


@contacts_bp.route("/contacts", methods=["POST"])
@jwt_required()
def create_contact():
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        if not data.get("full_name"):
            return jsonify({"error": "Full name is required"}), 400

        account_id = data.get("account_id")
        if not account_id and data.get("account_name"):
            acc = Account.query.filter_by(name=data["account_name"]).first()
            if acc:
                account_id = acc.id

        contact = Contact(
            user_id         = user_id,
            full_name       = data.get("full_name", "").strip(),
            email           = data.get("email", "").strip(),
            dob             = data.get("dob", "").strip(),
            phone           = data.get("phone", "").strip(),
            address_city    = data.get("address_city", "").strip(),
            address_state   = data.get("address_state", "").strip(),
            address_postal  = data.get("address_postal", "").strip(),
            address_country = data.get("address_country", "").strip(),
            account_id      = account_id,
            assigned_to     = data.get("assigned_to", "").strip(),
            team            = data.get("team", "").strip(),
            description     = data.get("description", "").strip(),
            photo_url       = data.get("photo_url", "").strip(),
        )
        db.session.add(contact)
        db.session.commit()
        return jsonify(contact.to_dict()), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@contacts_bp.route("/contacts/<contact_id>", methods=["PUT"])
@jwt_required()
def update_contact(contact_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        contact = Contact.query.get_or_404(contact_id)
        if not _can_access_contact(contact, user_id, user_role):
            return jsonify({"error": "Unauthorized"}), 403

        data = request.get_json()
        for field in [
            "full_name", "email", "dob", "phone",
            "address_city", "address_state", "address_postal", "address_country",
            "account_id", "assigned_to", "team", "description", "photo_url"
        ]:
            if field in data:
                setattr(contact, field, data[field])

        db.session.commit()
        return jsonify(contact.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@contacts_bp.route("/contacts/<contact_id>", methods=["DELETE"])
@jwt_required()
def delete_contact(contact_id):
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()

        contact = Contact.query.get_or_404(contact_id)
        if not _can_access_contact(contact, user_id, user_role):
            return jsonify({"error": "Unauthorized"}), 403

        db.session.delete(contact)
        db.session.commit()
        return jsonify({"message": "Contact deleted"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500