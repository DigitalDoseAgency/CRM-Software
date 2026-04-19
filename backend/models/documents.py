from extensions import db
from datetime import datetime

class EmployeeDocument(db.Model):
    __tablename__ = "employee_documents"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(100), db.ForeignKey('users.id', ondelete="CASCADE"), nullable=False)
    
    document_name = db.Column(db.String(255), nullable=False)
    
    # 🌟 Back to a simple string URL!
    file_url = db.Column(db.String(500), nullable=False)
    
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "document_name": self.document_name,
            "file_url": self.file_url,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None
        }