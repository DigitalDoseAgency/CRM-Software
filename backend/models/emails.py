from extensions import db

class Email(db.Model):
    __tablename__ = "email_messages" 
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(36), nullable=False)
    
    # Mapped exactly to your Supabase schema
    to_addr = db.Column(db.Text) 
    from_addr = db.Column(db.String(120), nullable=True)
    subject = db.Column(db.String(255))
    folder = db.Column(db.String(20), default='inbox')
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    cc_addr = db.Column(db.Text, nullable=True)
    bcc_addr = db.Column(db.Text, nullable=True)
    body_text = db.Column(db.Text, nullable=True)