from extensions import db

class Shift(db.Model):
    __tablename__ = 'shifts'
    id = db.Column(db.String, primary_key=True)
    employee_id = db.Column(db.String, db.ForeignKey('users.id'))
    shift_date = db.Column(db.Date)
    shift_type = db.Column(db.String)
    start_time = db.Column(db.Time)
    end_time = db.Column(db.Time)

    # Relationship to automatically fetch user data
    user = db.relationship('User', backref='shifts', foreign_keys=[employee_id])

    def to_dict(self):
        return {
            "id": self.id,
            "employee_id": self.employee_id,
            "shift_date": str(self.shift_date),
            "shift_type": self.shift_type,
            "start_time": str(self.start_time),
            "end_time": str(self.end_time),
            "employee_name": self.user.fullname if self.user else "Unknown"
        }