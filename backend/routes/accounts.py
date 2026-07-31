from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.account import Account
from models.user import User
from utils.activity_logger import log_activity, log_field_changes
from utils.permissions import get_current_user, get_role, can_access_record, apply_owner_scope

accounts_bp = Blueprint("accounts", __name__)


def _actor_name(user_id):
    u = User.query.get(user_id)
    if not u:
        return "Someone"
    return getattr(u, "fullname", None) or getattr(u, "username", None) or "Someone"


@accounts_bp.route("/accounts", methods=["GET"])
@accounts_bp.route("/accounts/my", methods=["GET"])
@jwt_required()
def get_accounts():
    user, user_id = get_current_user()

    query = Account.query.order_by(Account.created_at.desc())
    # admin/hr -> all accounts, manager -> team's accounts, employee -> own accounts
    query = apply_owner_scope(query, Account, "user_id", user, user_id)

    accounts = query.all()
    return jsonify([a.to_dict() for a in accounts]), 200


@accounts_bp.route("/accounts", methods=["POST"])
@jwt_required()
def create_account():
    user, user_id = get_current_user()
    if get_role(user) not in {"admin", "hr", "superadmin"}:
        return jsonify({"error": "Only admin or HR can create new accounts"}), 403

    data = request.get_json()

    if not data.get("name"):
        return jsonify({"error": "Account name is required"}), 400

    account_name = data.get("name", "").strip()
    current_year = datetime.utcnow().year
    generated_credentials = f"{account_name}@{current_year}"

    account = Account(
        user_id                = user_id,
        name                   = account_name,
        website                = data.get("website", "").strip(),
        industry               = data.get("industry", "").strip(),
        email                  = data.get("email", "").strip(),
        phone                  = data.get("phone", "").strip(),
        type                   = data.get("type", "Customer"),
        assigned_user          = data.get("assigned_user", "").strip(),
        description            = data.get("description", "").strip(),
        mobile_app_credentials = generated_credentials,
    )

    db.session.add(account)
    db.session.commit()

    log_activity(
        actor_id=user_id,
        actor_name=_actor_name(user_id),
        action="created",
        entity_type="Account",
        entity_id=account.id,
        entity_name=account.name,
    )

    return jsonify(account.to_dict()), 201


# PUT update account
@accounts_bp.route("/accounts/<int:account_id>", methods=["PUT"])
@jwt_required()
def update_account(account_id):
    user, user_id = get_current_user()
    if get_role(user) not in {"admin", "hr", "superadmin"}:
        return jsonify({"error": "Only admin or HR can edit accounts"}), 403

    account = Account.query.get_or_404(account_id)

    data = request.get_json()

    tracked_fields = [
        "name", "website", "industry", "email", "phone", "type",
        "assigned_user",
    ]
    before = {f: getattr(account, f) for f in tracked_fields}

    for field in [
        "name", "website", "industry", "email", "phone", "type",
        "assigned_user", "description",
    ]:
        if field in data:
            setattr(account, field, data[field])

    db.session.commit()

    changes = [
        (f, before[f], getattr(account, f))
        for f in tracked_fields
        if str(before[f]) != str(getattr(account, f))
    ]
    log_field_changes(
        actor_id=user_id,
        actor_name=_actor_name(user_id),
        entity_type="Account",
        entity_id=account.id,
        entity_name=account.name,
        changes=changes,
    )

    return jsonify(account.to_dict()), 200


# DELETE account
@accounts_bp.route("/accounts/<int:account_id>", methods=["DELETE"])
@jwt_required()
def delete_account(account_id):
    user, user_id = get_current_user()
    if get_role(user) not in {"admin", "hr", "superadmin"}:
        return jsonify({"error": "Only admin or HR can delete accounts"}), 403

    account = Account.query.get_or_404(account_id)

    account_name = account.name
    db.session.delete(account)
    db.session.commit()

    log_activity(
        actor_id=user_id,
        actor_name=_actor_name(user_id),
        action="deleted",
        entity_type="Account",
        entity_id=account_id,
        entity_name=account_name,
    )

    return jsonify({"message": "Account deleted"}), 200