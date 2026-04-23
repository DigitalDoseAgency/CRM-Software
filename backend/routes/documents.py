import os
import uuid
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
from models.documents import EmployeeDocument
from extensions import db
from flask_jwt_extended import jwt_required

from supabase import create_client, Client

documents_bp = Blueprint('documents_bp', __name__)

# Initialize Supabase Client (Put these credentials in your .env file!)
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

@documents_bp.route("/documents/upload", methods=["POST"])
@jwt_required()
def upload_document():
    user_id = request.form.get("employee_id")
    doc_name = request.form.get("document_name")
    
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    if file:
        original_filename = secure_filename(file.filename)
        # Create a unique path so files don't overwrite each other
        # e.g., "caf0f83d/offer_letter_12345.pdf"
        unique_filename = f"{user_id}/{uuid.uuid4().hex[:6]}_{original_filename}"
        
        # 🌟 1. Read the file into memory
        file_data = file.read()
        
        # 🌟 2. Upload directly to Supabase Storage
        res = supabase.storage.from_("employee_documents").upload(
            file=file_data,
            path=unique_filename,
            file_options={"content-type": file.mimetype} # Tells Supabase if it's a PDF/PNG
        )
        
        # 🌟 3. Get the public URL to save in your database
        public_url = supabase.storage.from_("employee_documents").get_public_url(unique_filename)

        # 4. Save the record to your Postgres Database
        new_doc = EmployeeDocument(
            user_id=user_id,
            document_name=doc_name,
            file_url=public_url # Save the Supabase URL!
        )
        db.session.add(new_doc)
        db.session.commit()

        return jsonify({"message": "File uploaded to Supabase!", "document": new_doc.to_dict()}), 201

@documents_bp.route("/documents/<string:employee_id>", methods=["GET"])
@jwt_required()
def get_documents(employee_id):
    docs = EmployeeDocument.query.filter_by(user_id=employee_id).all()
    return jsonify([doc.to_dict() for doc in docs]), 200