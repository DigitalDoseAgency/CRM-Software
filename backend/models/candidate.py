from extensions import db

class Candidate(db.Model):
    __tablename__ = 'candidates'
    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey('job_openings.id'))
    name = db.Column(db.String, nullable=False)
    email = db.Column(db.String)
    phone = db.Column(db.String)
    status = db.Column(db.String, default='applied')
    source = db.Column(db.String, default='Direct')
    interviewer_id = db.Column(db.String, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    meeting_status = db.Column(db.String, default='Pending')
    meeting_platform = db.Column(db.String, default='Google Meet')
    interview_time = db.Column(db.DateTime)
    job = db.relationship('JobOpening', backref='candidates')