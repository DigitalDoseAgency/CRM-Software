from extensions import db
from datetime import datetime

class Leave(db.Model):
    __tablename__ = 'leaves'

    id = db.Column(db.Integer, primary_key=True)
    
    # Foreign Key
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    
    # Fields
    leave_date = db.Column(db.Date, nullable=False)
    duration = db.Column(db.String(50), nullable=False, default='Full Day')
    leave_type = db.Column(db.String(50), nullable=False) 
    status = db.Column(db.String(50), nullable=False, default='Pending') 
    is_paid = db.Column(db.Boolean, nullable=False, default=False)
    reason = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    # Relationship
    user = db.relationship('User', foreign_keys=[user_id], backref=db.backref('leaves', lazy=True, cascade="all, delete-orphan"))

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.user.fullname if self.user else 'Unknown', 
            'role': self.user.role if self.user else 'Unknown',     
            'date': self.leave_date.strftime('%d-%m-%Y') if self.leave_date else None, 
            'duration': self.duration,
            'status': self.status,
            'type': self.leave_type,
            'paid': self.is_paid,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }