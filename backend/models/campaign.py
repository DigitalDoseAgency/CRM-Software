from extensions import db
from datetime import datetime

class Campaign(db.Model):
    __tablename__ = "campaigns"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(50))
    type = db.Column(db.String(50))

    start_date = db.Column(db.Date)
    end_date = db.Column(db.Date)

    budget = db.Column(db.Float)

    assigned_user_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"))

    description = db.Column(db.Text)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)