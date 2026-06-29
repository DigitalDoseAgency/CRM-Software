from extensions import db

class PerformanceObjective(db.Model):
    __tablename__ = 'performance_objectives'
    id = db.Column(db.BigInteger, primary_key=True)
    objective_name = db.Column(db.String, nullable=False)
    owner_id = db.Column(db.String, db.ForeignKey('users.id'))
    department = db.Column(db.String)
    start_date = db.Column(db.Date)
    end_date = db.Column(db.Date)
    progress_percentage = db.Column(db.Numeric)
    status = db.Column(db.String)