from extensions import db

class Payroll(db.Model):
    __tablename__ = 'payroll'
    __table_args__ = {'schema': 'public'}
    
    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.String(255), db.ForeignKey('public.users.id'), nullable=False)
    team_id = db.Column(db.String(50), db.ForeignKey('public.teams.id'))
    pay_period_start = db.Column(db.Date, nullable=False)
    pay_period_end = db.Column(db.Date, nullable=False)
    net_salary = db.Column(db.Numeric(12, 2), nullable=False)
    ctc = db.Column(db.Numeric(12, 2), nullable=False)
    paid_on = db.Column(db.DateTime, server_default=db.func.now())
    status = db.Column(db.String(20), default='Pending')

    def to_dict(self):
        return {
            "id": self.id,
            "employee_id": self.employee_id,
            "net_salary": float(self.net_salary),
            "ctc": float(self.ctc),
            "status": self.status,
            "duration": f"{self.pay_period_start} to {self.pay_period_end}"
        }