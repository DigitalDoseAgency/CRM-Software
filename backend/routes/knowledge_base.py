from datetime import datetime
from flask import Blueprint, jsonify, request
from extensions import db
from models.knowledge_base import (
    KnowledgeBaseArticle,
    KBCategory,
    KBPortal,
    KBTeam,
)

kb_bp = Blueprint("kb", __name__)

def parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None

def to_int(value):
    if value in (None, "", "null"):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None

def normalize_status(value):
    if not value:
        return "Draft"
    val = str(value).strip().lower().replace(" ", "_")
    mapping = {
        "draft": "Draft",
        "in_review": "In Review",
        "published": "Published",
        "archived": "Archived",
    }
    return mapping.get(val, "Draft")

def set_relationships(article, data):
    if "category_ids" in data:
        ids = [to_int(i) for i in data.get("category_ids", []) if to_int(i)]
        article.categories = (
            KBCategory.query.filter(KBCategory.id.in_(ids)).all()
            if ids else []
        )

    if "portal_ids" in data:
        ids = [to_int(i) for i in data.get("portal_ids", []) if to_int(i)]
        article.portals = (
            KBPortal.query.filter(KBPortal.id.in_(ids)).all()
            if ids else []
        )

    if "team_ids" in data:
        ids = [to_int(i) for i in data.get("team_ids", []) if to_int(i)]
        article.teams = (
            KBTeam.query.filter(KBTeam.id.in_(ids)).all()
            if ids else []
        )

@kb_bp.route("/articles", methods=["GET"])
def get_articles():
    try:
        from models.user import User 
        
        search = request.args.get("search", "").strip()
        status = request.args.get("status", "").strip()
        account = request.args.get("account", "").strip()

        query = KnowledgeBaseArticle.query

        if search:
            query = query.filter(KnowledgeBaseArticle.name.ilike(f"%{search}%"))
        if status:
            query = query.filter(KnowledgeBaseArticle.status == status)
        if account:
            query = query.filter(KnowledgeBaseArticle.account.ilike(f"%{account}%"))

        articles = query.order_by(KnowledgeBaseArticle.created_at.desc()).all()
        
        result = []
        for article in articles:
            art_dict = article.to_dict()
            if article.assigned_user_id:
                user = User.query.get(article.assigned_user_id)
                if user:
                    art_dict["assigned_user_name"] = getattr(user, "fullname", getattr(user, "username", "Unknown"))
                else:
                    art_dict["assigned_user_name"] = "Unassigned"
            else:
                art_dict["assigned_user_name"] = "Unassigned"
                
            result.append(art_dict)

        return jsonify(result), 200
    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return jsonify({"message": str(e)}), 500

@kb_bp.route("/articles/<int:article_id>", methods=["GET"])
def get_article(article_id):
    from models.user import User
    
    article = KnowledgeBaseArticle.query.get_or_404(article_id)
    art_dict = article.to_dict()
    
    if article.assigned_user_id:
        user = User.query.get(article.assigned_user_id)
        if user:
            art_dict["assigned_user_name"] = getattr(user, "fullname", getattr(user, "username", "Unknown"))
        else:
            art_dict["assigned_user_name"] = "Unassigned"
    else:
        art_dict["assigned_user_name"] = "Unassigned"
        
    return jsonify(art_dict), 200

@kb_bp.route("/articles", methods=["POST"])
def create_article():
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"message": "Name is required"}), 400

    article = KnowledgeBaseArticle(
        name=data["name"].strip(),
        status=normalize_status(data.get("status")),
        account=data.get("account"),
        language=data.get("language"),
        publish_date=parse_date(data.get("publish_date")),
        expiration_date=parse_date(data.get("expiration_date")),
        content=data.get("content"),
        assigned_user_id=data.get("assigned_user_id") or None,
    )
    set_relationships(article, data)
    db.session.add(article)
    db.session.commit()
    return jsonify({
        "message": "Article created successfully",
        "article": article.to_dict()
    }), 201

@kb_bp.route("/articles/<int:article_id>", methods=["PUT"])
def update_article(article_id):
    article = KnowledgeBaseArticle.query.get_or_404(article_id)
    data = request.get_json() or {}

    if "name" in data: article.name = data["name"].strip()
    if "status" in data: article.status = normalize_status(data.get("status"))
    if "account" in data: article.account = data.get("account")
    if "language" in data: article.language = data.get("language")
    if "publish_date" in data: article.publish_date = parse_date(data.get("publish_date"))
    if "expiration_date" in data: article.expiration_date = parse_date(data.get("expiration_date"))
    if "content" in data: article.content = data.get("content")
    if "assigned_user_id" in data: article.assigned_user_id = data.get("assigned_user_id") or None

    set_relationships(article, data)
    db.session.commit()
    return jsonify({
        "message": "Article updated successfully",
        "article": article.to_dict()
    }), 200

@kb_bp.route("/articles/<int:article_id>", methods=["DELETE"])
def delete_article(article_id):
    article = KnowledgeBaseArticle.query.get_or_404(article_id)
    db.session.delete(article)
    db.session.commit()
    return jsonify({"message": "Article deleted successfully"}), 200

@kb_bp.route("/options", methods=["GET"])
def get_options():
    return jsonify({
        "statuses": ["Draft", "In Review", "Published", "Archived"],
        "languages": ["Any", "English", "Hindi", "Gujarati", "Spanish"],
        "categories": [{"id": c.id, "name": c.name} for c in KBCategory.query.order_by(KBCategory.name.asc()).all()],
        "portals": [{"id": p.id, "name": p.name} for p in KBPortal.query.order_by(KBPortal.name.asc()).all()],
        "teams": [{"id": t.id, "name": t.name} for t in KBTeam.query.order_by(KBTeam.name.asc()).all()],
    }), 200