from extensions import db

class Designation(db.Model):
    __tablename__ = 'designations'
    
    id = db.Column(db.String(36), primary_key=True) # Assuming UUID string format from Supabase
    name = db.Column(db.String(255), nullable=False)
    parent_designation = db.Column(db.String(255))
    status = db.Column(db.String(50), default='Active')
    employee_id = db.Column(db.String(36))
    created_at = db.Column(db.DateTime, default=db.func.now())

    def to_dict(self):
        """
        Converts the model instance to a dictionary for JSON responses.
        Mapping 'name' to the user's Fullname and 'parent_designation' to their Title.
        """
        return {
            "id": self.id,
            "name": self.name,
            "parent_designation": self.parent_designation,
            "status": self.status,
            "employee_id": self.employee_id,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }