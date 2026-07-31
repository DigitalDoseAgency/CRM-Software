from extensions import db
from datetime import datetime

# Many-to-many link table: one document can be linked to multiple accounts
document_accounts = db.Table(
    "document_accounts",
    db.Column("document_id", db.Integer, db.ForeignKey("documents.id", ondelete="CASCADE"), primary_key=True),
    db.Column("account_id", db.Integer, db.ForeignKey("accounts.id", ondelete="CASCADE"), primary_key=True),
)


class Document(db.Model):
    __tablename__ = "documents"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)

    file_url = db.Column(db.String(500))
    file_key = db.Column(db.String(500))  # path in Supabase storage bucket, needed to delete the file later

    type = db.Column(db.String(50))          # e.g. Contract, Invoice, Report, Other
    status = db.Column(db.String(30), default="Draft")  # Draft, Active, Expired, Archived

    publish_date = db.Column(db.Date)
    expiration_date = db.Column(db.Date)
    description = db.Column(db.Text)

    # Users.id is a String(36) UUID
    employee_id = db.Column(db.String(36), db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    assigned_user_id = db.Column(db.String(36), db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee = db.relationship("User", foreign_keys=[employee_id])
    assigned_user = db.relationship("User", foreign_keys=[assigned_user_id])
    accounts = db.relationship("Account", secondary=document_accounts, backref="documents")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "file_url": self.file_url,
            "type": self.type,
            "status": self.status,
            "publish_date": self.publish_date.isoformat() if self.publish_date else None,
            "expiration_date": self.expiration_date.isoformat() if self.expiration_date else None,
            "description": self.description,
            "employee_id": self.employee_id,
            "employee_name": self.employee.fullname if self.employee else None,
            "assigned_user_id": self.assigned_user_id,
            "assigned_user_name": self.assigned_user.fullname if self.assigned_user else None,
            "accounts": [{"id": a.id, "name": a.name} for a in self.accounts],
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


# Kept so nothing else importing the old name breaks
EmployeeDocument = Document