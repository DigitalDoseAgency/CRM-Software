from extensions import db
from datetime import datetime

class SalesTarget(db.Model):
    __tablename__ = "sales_targets"

    id              = db.Column(db.Integer, primary_key=True)
    user_id         = db.Column(db.String, nullable=False)
    name            = db.Column(db.String(200), nullable=False)
    assigned_user   = db.Column(db.String(100))
    team            = db.Column(db.String(100))
    target_amount   = db.Column(db.Float)
    achieved_amount = db.Column(db.Float, default=0)
    start_date      = db.Column(db.Date)
    end_date        = db.Column(db.Date)
    status          = db.Column(db.String(50), default="Active")
    description     = db.Column(db.Text)

    # Comma-separated lists of related record IDs — same pattern already
    # used by Call.attendees_users / attendees_contacts / attendees_leads,
    # so this doesn't need a new association-table migration.
    contact_ids     = db.Column(db.Text)
    lead_ids        = db.Column(db.Text)
    account_ids     = db.Column(db.Text)

    created_at      = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at      = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    @staticmethod
    def parse_ids(value):
        if not value:
            return []
        out = []
        for v in str(value).split(","):
            v = v.strip()
            if v.isdigit():
                out.append(int(v))
        return out

    @staticmethod
    def stringify_ids(values):
        if not values:
            return None
        cleaned = []
        for v in values:
            try:
                cleaned.append(str(int(v)))
            except (TypeError, ValueError):
                continue
        return ",".join(cleaned) if cleaned else None

    def to_dict(self):
        progress_percent = None
        if self.target_amount and self.target_amount > 0:
            progress_percent = round(((self.achieved_amount or 0) / self.target_amount) * 100, 1)

        return {
            "id":               self.id,
            "name":             self.name,
            "assigned_user":    self.assigned_user,
            "team":             self.team,
            "target_amount":    self.target_amount,
            "achieved_amount":  self.achieved_amount,
            "progress_percent": progress_percent,
            "start_date":       str(self.start_date) if self.start_date else None,
            "end_date":         str(self.end_date) if self.end_date else None,
            "status":           self.status,
            "description":      self.description,
            "contact_ids":      self.parse_ids(self.contact_ids),
            "lead_ids":         self.parse_ids(self.lead_ids),
            "account_ids":      self.parse_ids(self.account_ids),
            "created_at":       self.created_at.isoformat() if self.created_at else None,
            "updated_at":       self.updated_at.isoformat() if self.updated_at else None,
        }