from extensions import db

class JobOpening(db.Model):
    __tablename__ = 'job_openings'
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String, nullable=False)
    team_id = db.Column(db.String, db.ForeignKey('teams.id'))
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, server_default=db.func.now())