from flask import Blueprint, request, jsonify
from supabase import create_client
import os
from flask_jwt_extended import jwt_required, get_jwt_identity

emails_bp = Blueprint("emails_bp", __name__)

_supabase_client = None

def get_supabase_client():
    global _supabase_client
    if _supabase_client is None:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_KEY")
        if not url or not key:
            print("[emails] Supabase credentials missing")
            return None
        try:
            _supabase_client = create_client(url, key)
        except Exception as e:
            print(f"[emails] Supabase client init error: {e}")
            _supabase_client = None
    return _supabase_client


@emails_bp.route("/send", methods=["POST"])
@jwt_required()
def send_email():
    data = request.json
    sender_user_id = get_jwt_identity()
    receiver_email = data.get("receiver")
    
    supabase = get_supabase_client()
    if not supabase:
        return jsonify({"error": "Supabase service is not configured"}), 500
    
    try:
        # 1. Save to the SENDER'S "Sent" folder
        # We do NOT include 'id' so the database auto-increments it
        supabase.table("email_messages").insert({
            "user_id": sender_user_id, 
            "to_addr": receiver_email, 
            "subject": data.get("subject"), 
            "body_text": data.get("body"),
            "folder": "sent",
            "date_received": "now()"
        }).execute()
        
        # 2. Check if the recipient exists in your 'users' table
        recipient = supabase.table("users").select("id").eq("email", receiver_email).execute()
        
        # 3. If recipient exists, save to their "Inbox"
        if recipient.data:
            supabase.table("email_messages").insert({
                "user_id": recipient.data[0]['id'], 
                "from_addr": "internal-user@digitaldose.com",
                "to_addr": receiver_email, 
                "subject": data.get("subject"), 
                "body_text": data.get("body"),
                "folder": "inbox",
                "date_received": "now()"
            }).execute()
        
        return jsonify({"message": "Internal email sent successfully!"}), 200
    except Exception as e:
        print(f"DEBUG ERROR: {e}")
        return jsonify({"error": str(e)}), 500

@emails_bp.route("/save-draft", methods=["POST"])
@jwt_required()
def save_draft():
    data = request.json
    user_id = get_jwt_identity()
    try:
        # We do NOT include 'id' so the database auto-increments it
        supabase.table("email_messages").insert({
            "user_id": user_id,
            "to_addr": data.get("receiver"),
            "subject": data.get("subject"),
            "body_text": data.get("body"),
            "folder": "drafts",
            "date_received": "now()"
        }).execute()
        return jsonify({"message": "Draft saved"}), 200
    except Exception as e:
        print(f"DEBUG ERROR: {e}")
        return jsonify({"error": str(e)}), 500

@emails_bp.route("/list/<folder>", methods=["GET"])
@jwt_required()
def list_emails(folder):
    user_id = get_jwt_identity()
    
    # Query Supabase, filtering by user and the specific folder
    res = supabase.table("email_messages") \
        .select("*") \
        .eq("user_id", user_id) \
        .eq("folder", folder) \
        .order("date_received", desc=True) \
        .execute()
    
    return jsonify([{
        "id": e.get('id'), 
        "subject": e.get('subject', 'No Subject'), 
        "receiver": e.get('to_addr', ''), 
        "date_received": e.get('date_received') 
    } for e in res.data]), 200

@emails_bp.route("/move", methods=["POST"])
@jwt_required()
def move_email():
    data = request.json
    email_ids = data.get("ids") 
    new_folder = data.get("folder")
    
    try:
        supabase.table("email_messages") \
            .update({"folder": new_folder}) \
            .in_("id", email_ids) \
            .execute()
        return jsonify({"message": f"Emails moved to {new_folder}"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@emails_bp.route("/bulk-action", methods=["POST"])
@jwt_required()
def bulk_action():
    data = request.json
    email_ids = data.get("ids")
    action = data.get("action") 
    
    try:
        if action == "restore":
            supabase.table("email_messages").update({"folder": "inbox"}).in_("id", email_ids).execute()
        elif action == "clear":
            supabase.table("email_messages").delete().in_("id", email_ids).execute()
        return jsonify({"message": f"Action {action} successful"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500