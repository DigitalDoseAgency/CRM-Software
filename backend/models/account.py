from extensions import db
from datetime import datetime

class Account(db.Model):
    __tablename__ = "accounts"

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.String, nullable=False)
    name       = db.Column(db.String(150), nullable=False)
    website    = db.Column(db.String(200))
    industry   = db.Column(db.String(100))
    email      = db.Column(db.String(120))
    phone      = db.Column(db.String(30))
    type       = db.Column(db.String(50))

    assigned_user          = db.Column(db.String(100))
    description            = db.Column(db.Text)
    mobile_app_credentials = db.Column(db.String(255))

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id":                     self.id,
            "name":                   self.name,
            "website":                self.website,
            "industry":               self.industry,
            "email":                  self.email,
            "phone":                  self.phone,
            "type":                   self.type,
            "assigned_user":          self.assigned_user,
            "description":            self.description,
            "mobile_app_credentials": self.mobile_app_credentials,
            "created_at":             self.created_at.isoformat() if self.created_at else None,
        }