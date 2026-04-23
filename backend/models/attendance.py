from extensions import db

class Attendance(db.Model):
    __tablename__ = "attendance"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete="CASCADE"), nullable=False)
    date = db.Column(db.String(50), nullable=False)  # e.g., '2026-04-13'
    status = db.Column(db.String(50), nullable=False) # e.g., 'Present', 'Late'
    time_logged = db.Column(db.String(50), nullable=True) # e.g., '09:45:00'

    # 🌟 This ensures an employee can't mark attendance twice on the same day!
    __table_args__ = (
        db.UniqueConstraint('user_id', 'date', name='unique_user_date'),
    )

    # Optional: Relationship back to the User model
    user = db.relationship('User', backref=db.backref('attendance_records', lazy=True, cascade="all, delete-orphan"))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "date": self.date,
            "status": self.status,
            "time_logged": self.time_logged
        }