from datetime import datetime
from extensions import db

article_categories = db.Table('article_categories',
    db.Column('article_id', db.Integer, db.ForeignKey('knowledge_base_articles.id'), primary_key=True),
    db.Column('category_id', db.Integer, db.ForeignKey('kb_categories.id'), primary_key=True)
)

article_portals = db.Table('article_portals',
    db.Column('article_id', db.Integer, db.ForeignKey('knowledge_base_articles.id'), primary_key=True),
    db.Column('portal_id', db.Integer, db.ForeignKey('kb_portals.id'), primary_key=True)
)

article_teams = db.Table('article_teams',
    db.Column('article_id', db.Integer, db.ForeignKey('knowledge_base_articles.id'), primary_key=True),
    db.Column('team_id', db.Integer, db.ForeignKey('kb_teams.id'), primary_key=True)
)

class KBCategory(db.Model):
    __tablename__ = 'kb_categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)

class KBPortal(db.Model):
    __tablename__ = 'kb_portals'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)

class KBTeam(db.Model):
    __tablename__ = 'kb_teams'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)

class KnowledgeBaseArticle(db.Model):
    __tablename__ = 'knowledge_base_articles'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(50), default='Draft')
    account = db.Column(db.String(255))
    language = db.Column(db.String(50), default='English')
    publish_date = db.Column(db.Date)
    expiration_date = db.Column(db.Date)
    content = db.Column(db.Text)
    
    assigned_user_id = db.Column(db.String(36)) 
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    categories = db.relationship('KBCategory', secondary=article_categories, lazy='subquery',
        backref=db.backref('articles', lazy=True))
    portals = db.relationship('KBPortal', secondary=article_portals, lazy='subquery',
        backref=db.backref('articles', lazy=True))
    teams = db.relationship('KBTeam', secondary=article_teams, lazy='subquery',
        backref=db.backref('articles', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'status': self.status,
            'account': self.account,
            'language': self.language,
            'publish_date': self.publish_date.strftime('%Y-%m-%d') if self.publish_date else None,
            'expiration_date': self.expiration_date.strftime('%Y-%m-%d') if self.expiration_date else None,
            'content': self.content,
            
            'assigned_user_id': self.assigned_user_id,
            
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'categories': [{'id': c.id, 'name': c.name} for c in self.categories],
            'portals': [{'id': p.id, 'name': p.name} for p in self.portals],
            'teams': [{'id': t.id, 'name': t.name} for t in self.teams]
        }