import os
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
from flask_jwt_extended import jwt_required

from models.documents import Document
from models.account import Account
from extensions import db
from utils.permissions import get_current_user, get_role, can_view_employee_profile, ADMIN_ROLES

from supabase import create_client, Client

documents_bp = Blueprint('documents_bp', __name__)

BUCKET = "employee_documents"
_supabase_client = None


def get_supabase_client():
    global _supabase_client
    if _supabase_client is None:
        url = os.environ.get("SUPABASE_URL")
        key = (
            os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
            or os.environ.get("SUPABASE_SERVICE_KEY")
            or os.environ.get("SUPABASE_KEY")
        )
        if not url or not key:
            print("[documents] Supabase credentials missing in environment")
            return None
        try:
            _supabase_client = create_client(url, key)
        except Exception as e:
            print(f"[documents] Error initializing Supabase client: {e}")
            _supabase_client = None
    return _supabase_client


def _parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return None


def _attach_accounts(document, account_ids):
    if account_ids is None:
        return
    document.accounts = (
        Account.query.filter(Account.id.in_(account_ids)).all() if account_ids else []
    )


def _get_account_ids_from_request(data):
    # works for both multipart/form ImmutableMultiDict and plain JSON dict
    if hasattr(data, "getlist"):
        raw = data.getlist("account_ids") or data.getlist("account_ids[]")
    else:
        raw = data.get("account_ids") or []
    return [int(a) for a in raw if str(a).isdigit()]


@documents_bp.route("/documents/upload", methods=["POST"])
@jwt_required()
def upload_document():
    user, user_id = get_current_user()
    role = get_role(user)

    if role not in ADMIN_ROLES:
        return jsonify({"error": "Permission denied. Only Admin and HR can create documents."}), 403

    doc_name = request.form.get("document_name")
    if not doc_name:
        return jsonify({"error": "document_name is required"}), 400

    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    employee_id = request.form.get("employee_id") or None
    assigned_user_id = request.form.get("assigned_user_id") or user_id
    account_ids = _get_account_ids_from_request(request.form)

    original_filename = secure_filename(file.filename)
    scope = employee_id or "general"
    unique_filename = f"{scope}/{uuid.uuid4().hex[:8]}_{original_filename}"
    file_data = file.read()

    supabase = get_supabase_client()
    if not supabase:
        return jsonify({"error": "Supabase storage service is not configured"}), 500

    try:
        supabase.storage.from_(BUCKET).upload(
            file=file_data,
            path=unique_filename,
            file_options={"content-type": file.mimetype or "application/octet-stream"}
        )
        public_url = supabase.storage.from_(BUCKET).get_public_url(unique_filename)
    except Exception as e:
        print(f"Supabase upload error: {e}")
        return jsonify({"error": f"Failed to upload file to storage: {str(e)}"}), 500

    try:
        new_doc = Document(
            name=doc_name,
            file_url=public_url,
            file_key=unique_filename,
            type=request.form.get("type"),
            status=request.form.get("status", "Draft"),
            publish_date=_parse_date(request.form.get("publish_date")),
            expiration_date=_parse_date(request.form.get("expiration_date")),
            description=request.form.get("description"),
            employee_id=employee_id,
            assigned_user_id=assigned_user_id,
        )
        _attach_accounts(new_doc, account_ids)

        db.session.add(new_doc)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Database save error: {e}")
        return jsonify({"error": f"Failed to save document record: {str(e)}"}), 500

    return jsonify({"message": "File uploaded to Supabase!", "document": new_doc.to_dict()}), 201


@documents_bp.route("/documents", methods=["GET"])
@jwt_required()
def list_documents():
    user, user_id = get_current_user()
    role = get_role(user)

    query = Document.query

    employee_id = request.args.get("employee_id")
    account_id = request.args.get("account_id")
    search = request.args.get("search")

    if employee_id:
        if not can_view_employee_profile(employee_id, user_id, role):
            return jsonify({"error": "Unauthorized"}), 403
        query = query.filter(Document.employee_id == employee_id)

    if account_id:
        query = query.filter(Document.accounts.any(Account.id == int(account_id)))
    if search:
        query = query.filter(Document.name.ilike(f"%{search}%"))

    docs = query.order_by(Document.created_at.desc()).all()
    return jsonify([d.to_dict() for d in docs]), 200


@documents_bp.route("/documents/<int:document_id>", methods=["GET"])
@jwt_required()
def get_document(document_id):
    user, user_id = get_current_user()
    doc = Document.query.get_or_404(document_id)

    if not can_view_employee_profile(doc.employee_id, user_id, get_role(user)):
        return jsonify({"error": "Unauthorized"}), 403

    return jsonify(doc.to_dict()), 200


# Kept for backward compatibility with the original per-employee lookup
@documents_bp.route("/documents/employee/<string:employee_id>", methods=["GET"])
@jwt_required()
def get_documents_by_employee(employee_id):
    user, user_id = get_current_user()

    if not can_view_employee_profile(employee_id, user_id, get_role(user)):
        return jsonify({"error": "Unauthorized"}), 403

    docs = Document.query.filter_by(employee_id=employee_id).all()
    return jsonify([d.to_dict() for d in docs]), 200


@documents_bp.route("/documents/<int:document_id>", methods=["PUT"])
@jwt_required()
def update_document(document_id):
    user, user_id = get_current_user()
    role = get_role(user)

    if role not in ADMIN_ROLES:
        return jsonify({"error": "Permission denied. Only Admin and HR can update documents."}), 403

    doc = Document.query.get_or_404(document_id)

    # Accept either multipart/form (when replacing the file) or JSON (metadata-only edit)
    data = request.form if request.form else (request.get_json(silent=True) or {})

    doc.name = data.get("document_name", doc.name)
    doc.type = data.get("type", doc.type)
    doc.status = data.get("status", doc.status)
    doc.description = data.get("description", doc.description)
    if "employee_id" in data:
        doc.employee_id = data.get("employee_id") or None
    if "assigned_user_id" in data:
        doc.assigned_user_id = data.get("assigned_user_id") or None

    if "publish_date" in data:
        doc.publish_date = _parse_date(data.get("publish_date"))
    if "expiration_date" in data:
        doc.expiration_date = _parse_date(data.get("expiration_date"))

    accounts_submitted = (
        "account_ids" in data or "account_ids[]" in data or "account_ids_submitted" in data or
        (hasattr(data, "getlist") and ("account_ids" in data or "account_ids[]" in data or "account_ids_submitted" in data))
    )
    if accounts_submitted:
        _attach_accounts(doc, _get_account_ids_from_request(data))

    # Optional: replace the file
    if 'file' in request.files and request.files['file'].filename:
        file = request.files['file']
        original_filename = secure_filename(file.filename)
        scope = doc.employee_id or "general"
        unique_filename = f"{scope}/{uuid.uuid4().hex[:8]}_{original_filename}"
        file_data = file.read()

        supabase = get_supabase_client()
        if not supabase:
            return jsonify({"error": "Supabase storage service is not configured"}), 500

        try:
            supabase.storage.from_(BUCKET).upload(
                file=file_data,
                path=unique_filename,
                file_options={"content-type": file.mimetype or "application/octet-stream"}
            )
            if doc.file_key:
                try:
                    supabase.storage.from_(BUCKET).remove([doc.file_key])
                except Exception:
                    pass

            doc.file_url = supabase.storage.from_(BUCKET).get_public_url(unique_filename)
            doc.file_key = unique_filename
        except Exception as e:
            print(f"Supabase replace file error: {e}")
            return jsonify({"error": f"Failed to upload replacement file: {str(e)}"}), 500

    try:
        doc.updated_at = datetime.utcnow()
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Database update error: {e}")
        return jsonify({"error": f"Failed to update document record: {str(e)}"}), 500

    return jsonify({"message": "Document updated", "document": doc.to_dict()}), 200


@documents_bp.route("/documents/<int:document_id>", methods=["DELETE"])
@jwt_required()
def delete_document(document_id):
    user, user_id = get_current_user()
    role = get_role(user)

    if role not in ADMIN_ROLES:
        return jsonify({"error": "Permission denied. Only Admin and HR can delete documents."}), 403

    doc = Document.query.get_or_404(document_id)

    supabase = get_supabase_client()
    if supabase and doc.file_key:
        try:
            supabase.storage.from_(BUCKET).remove([doc.file_key])
        except Exception:
            pass  # don't block deletion of the DB record if storage cleanup fails

    db.session.delete(doc)
    db.session.commit()
    return jsonify({"message": "Document deleted"}), 200