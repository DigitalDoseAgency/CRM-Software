from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.contact import Contact
from models.account import Account
from models.user import User
from utils.activity_logger import log_activity, log_field_changes

contacts_bp = Blueprint("contacts", __name__)


def _can_access_contact(contact, user_id, user_role):
    """Bypasses isolation checks if the profile holds admin or hr rights"""
    if not contact:
        return False
    if str(user_role).lower() in ["admin", "hr", "superadmin"]:
        return True
    return str(contact.user_id) == str(user_id)


def _actor_name(user_id):
    u = User.query.get(user_id)
    if not u:
        return "Someone"
    return getattr(u, "fullname", None) or getattr(u, "username", None) or "Someone"


def _to_int_or_none(val):
    """Account dropdown sends '' when nothing is selected - an empty
    string is not a valid value for an Integer FK column and Postgres
    will reject it outright, so normalize blank/invalid input to None."""
    if val in (None, ""):
        return None
    try:
        return int(val)
    except (ValueError, TypeError):
        return None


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
        current_user = User.query.get(user_id)
        user_role = str(getattr(current_user, "role", "employee")).lower()
        if user_role not in ["admin", "hr", "superadmin"]:
            return jsonify({"error": "Only admin or HR can create new contacts"}), 403

        data = request.get_json()
        if not data.get("full_name"):
            return jsonify({"error": "Full name is required"}), 400

        account_id = _to_int_or_none(data.get("account_id"))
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

        log_activity(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            action="created",
            entity_type="Contact",
            entity_id=contact.id,
            entity_name=contact.full_name,
            team=contact.team,
        )

        return jsonify(contact.to_dict()), 201
    except Exception as e:
        # Without this rollback, a failed insert (e.g. bad FK value, or a
        # value too long for its column) leaves the SQLAlchemy session in
        # an aborted-transaction state - every request after this one
        # would then fail too, even valid ones, until the app restarted.
        db.session.rollback()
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

        tracked_fields = [
            "full_name", "email", "phone", "address_city", "address_state",
            "address_country", "account_id", "assigned_to", "team",
        ]
        before = {f: getattr(contact, f) for f in tracked_fields}

        for field in [
            "full_name", "email", "dob", "phone",
            "address_city", "address_state", "address_postal", "address_country",
            "account_id", "assigned_to", "team", "description", "photo_url"
        ]:
            if field in data:
                if field == "account_id":
                    setattr(contact, field, _to_int_or_none(data[field]))
                else:
                    setattr(contact, field, data[field])

        db.session.commit()

        changes = [
            (f, before[f], getattr(contact, f))
            for f in tracked_fields
            if str(before[f]) != str(getattr(contact, f))
        ]
        log_field_changes(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            entity_type="Contact",
            entity_id=contact.id,
            entity_name=contact.full_name,
            changes=changes,
            team=contact.team,
        )

        return jsonify(contact.to_dict()), 200
    except Exception as e:
        db.session.rollback()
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

        contact_name = contact.full_name
        contact_team = contact.team
        db.session.delete(contact)
        db.session.commit()

        log_activity(
            actor_id=user_id,
            actor_name=_actor_name(user_id),
            action="deleted",
            entity_type="Contact",
            entity_id=contact_id,
            entity_name=contact_name,
            team=contact_team,
        )

        return jsonify({"message": "Contact deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500