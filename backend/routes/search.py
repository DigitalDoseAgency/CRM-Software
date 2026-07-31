from flask import Blueprint, request, jsonify
from supabase import create_client
import os
from flask_jwt_extended import jwt_required

search_bp = Blueprint("search_bp", __name__)

_supabase_client = None

def get_supabase_client():
    global _supabase_client
    if _supabase_client is None:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_KEY")
        if not url or not key:
            print("[search] Supabase credentials missing")
            return None
        try:
            _supabase_client = create_client(url, key)
        except Exception as e:
            print(f"[search] Supabase client init error: {e}")
            _supabase_client = None
    return _supabase_client


@search_bp.route("/search", methods=["GET"])
@jwt_required()
def search_crm():
    query = request.args.get("q", "")
    if not query:
        return jsonify([]), 200

    supabase = get_supabase_client()
    if not supabase:
        return jsonify([]), 200
        
    try:
        # Tables mapped to your exact schema
        accounts = supabase.table("accounts").select("id, name").ilike("name", f"%{query}%").execute()
        contacts = supabase.table("contacts").select("id, full_name").ilike("full_name", f"%{query}%").execute()
        meetings = supabase.table("meetings").select("id, title").ilike("title", f"%{query}%").execute()
        tasks = supabase.table("tasks").select("id, title").ilike("title", f"%{query}%").execute()
        cases = supabase.table("cases").select("id, title").ilike("title", f"%{query}%").execute()
        
        # Combine into one result list
        results = [
            *[{"name": r["name"], "id": r["id"], "type": "Account"} for r in accounts.data],
            *[{"name": r["full_name"], "id": r["id"], "type": "Contact"} for r in contacts.data],
            *[{"name": r["title"], "id": r["id"], "type": "Meeting"} for r in meetings.data],
            *[{"name": r["title"], "id": r["id"], "type": "Task"} for r in tasks.data],
            *[{"name": r["title"], "id": r["id"], "type": "Case"} for r in cases.data]
        ]
        
        return jsonify(results), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500