from extensions import db

class Appreciation(db.Model):
    __tablename__ = 'appreciations'
    
    id = db.Column(db.BigInteger, primary_key=True)
    employee_id = db.Column(db.Text, db.ForeignKey('users.id'))
    employee_name = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(100), nullable=False)
    award_name = db.Column(db.String(255), nullable=False)
    date = db.Column(db.Date, nullable=False)
    avatar = db.Column(db.Text)

    def to_dict(self):
        return {
            "id": self.id,
            "employee_id": self.employee_id,
            "employee_name": self.employee_name,
            "role": self.role,
            "award_name": self.award_name,
            "date": str(self.date),
            "avatar": self.avatar
        }