from extensions import db
from datetime import datetime

class Project(db.Model):
    __tablename__ = "projects"

    id           = db.Column(db.Integer, primary_key=True)
    user_id      = db.Column(db.String, nullable=False)
    name         = db.Column(db.String(200), nullable=False)
    account      = db.Column(db.String(150))
    board        = db.Column(db.String(100), default="General")
    status       = db.Column(db.String(50), default="Active")
    team_id      = db.Column(db.String(36), db.ForeignKey("teams.id"))
    date_start   = db.Column(db.Date)
    date_end     = db.Column(db.Date)
    members      = db.Column(db.Text)  # comma-separated names, e.g. "Vikram, Neha"
    description  = db.Column(db.Text)
    created_by   = db.Column(db.String(100))
    created_at   = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at   = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    team = db.relationship("Team", foreign_keys=[team_id])

    def to_dict(self):
        return {
            "id":          self.id,
            "name":        self.name,
            "account":     self.account,
            "board":       self.board,
            "status":      self.status,
            "team_id":     self.team_id,
            "team_name":   self.team.name if self.team else None,
            "date_start":  str(self.date_start) if self.date_start else None,
            "date_end":    str(self.date_end) if self.date_end else None,
            "members":     [m.strip() for m in self.members.split(",")] if self.members else [],
            "description": self.description,
            "created_by":  self.created_by,
            "created_at":  self.created_at.isoformat() if self.created_at else None,
            "updated_at":  self.updated_at.isoformat() if self.updated_at else None,
        }