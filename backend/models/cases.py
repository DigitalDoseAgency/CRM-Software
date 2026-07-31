from extensions import db

class Case(db.Model):
    __tablename__ = "cases"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(36),db.ForeignKey("users.id"))
    assigned_user_id = db.Column(
        db.String(36),
        db.ForeignKey("users.id"),
        nullable=False
    )

    title = db.Column(db.String(255), nullable=False)
    number = db.Column(db.String(50))
    type = db.Column(db.String(50))
    status = db.Column(db.String(50))
    priority = db.Column(db.String(50))
    contact = db.Column(db.String(100))
    account_id = db.Column(db.Integer, db.ForeignKey('accounts.id'))
    description = db.Column(db.Text)
    
    assigned_user_rel = db.relationship('User', foreign_keys=[assigned_user_id])
    account = db.relationship('Account', foreign_keys=[account_id])

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.now()
    )

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.assigned_user_id,
            "title": self.title,
            "number": self.number,
            "type": self.type,
            "status": self.status,
            "priority": self.priority,
            # Raw FK values — needed so an edit form can pre-select the correct
            # dropdown option, not just display the resolved name.
            "assigned_user_id": self.assigned_user_id,
            "account_id": self.account_id,
            "assigned_user": self.assigned_user_rel.fullname if self.assigned_user_id else None,
            "contact": self.contact,
            "account_name": self.account.name if self.account else None,
            "description": self.description,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }