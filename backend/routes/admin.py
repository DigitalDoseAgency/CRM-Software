import sys
import platform
import sqlalchemy
import flask as flask_module
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy import text

from extensions import db
from models.user import User
from models.app_settings import AppSetting, DEFAULT_SETTINGS

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/roles-summary", methods=["GET"])
@jwt_required()
def roles_summary():
    """
    Distinct roles actually in use right now, with a live user count per
    role. There's no separate Role table in this app (User.role is just
    a string column), so this is a derived summary rather than an
    editable permissions system.
    """
    users = User.query.all()
    counts = {}
    for u in users:
        role = (u.role or "unassigned").strip() or "unassigned"
        counts[role] = counts.get(role, 0) + 1

    summary = [{"role": role, "count": count} for role, count in sorted(counts.items())]
    return jsonify({"total_users": len(users), "roles": summary}), 200


@admin_bp.route("/system-info", methods=["GET"])
@jwt_required()
def system_info():
    """
    Read-only status card. Checks the DB connection with a real query
    rather than assuming it's up, and reports the actual Python/Flask
    versions running the process.
    """
    db_status = "connected"
    try:
        db.session.execute(text("SELECT 1"))
    except Exception:
        db_status = "disconnected"

    return jsonify({
        "server_status": "online",
        "database_status": db_status,
        "python_version": sys.version.split(" ")[0],
        "flask_version": flask_module.__version__,
    }), 200


@admin_bp.route("/system-requirements", methods=["GET"])
@jwt_required()
def system_requirements():
    """
    Real environment info for the running backend process — not a static
    'requirements' checklist, just what's actually installed and running.
    """
    return jsonify({
        "python_version": sys.version.split(" ")[0],
        "flask_version": flask_module.__version__,
        "sqlalchemy_version": sqlalchemy.__version__,
        "os": platform.platform(),
        "database": "PostgreSQL (Supabase)",
    }), 200


@admin_bp.route("/app-settings", methods=["GET"])
@jwt_required()
def get_app_settings():
    """
    Returns saved settings merged with defaults for any key that's
    never been written yet, so the form always has something sensible
    to show instead of blank fields.
    """
    rows = {s.key: s.value for s in AppSetting.query.all()}
    merged = {**DEFAULT_SETTINGS, **rows}
    return jsonify(merged), 200


@admin_bp.route("/app-settings", methods=["PUT"])
@jwt_required()
def update_app_settings():
    """
    Upserts whichever settings keys are sent. Only accepts keys we know
    about (DEFAULT_SETTINGS) so this can't be used to write arbitrary
    rows into the table.
    """
    data = request.get_json(silent=True) or {}
    allowed_keys = set(DEFAULT_SETTINGS.keys())

    for key, value in data.items():
        if key not in allowed_keys:
            continue
        setting = AppSetting.query.get(key)
        if setting:
            setting.value = str(value)
        else:
            setting = AppSetting(key=key, value=str(value))
            db.session.add(setting)

    db.session.commit()

    rows = {s.key: s.value for s in AppSetting.query.all()}
    merged = {**DEFAULT_SETTINGS, **rows}
    return jsonify(merged), 200