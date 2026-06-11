from flask import Blueprint, request, jsonify
from extensions import db
from models.emails import Email
from flask_jwt_extended import jwt_required, get_jwt_identity
import smtplib
from email.message import EmailMessage

emails_bp = Blueprint("emails_bp", __name__)

@emails_bp.route("/send", methods=["POST"])
@jwt_required()
def send_email():
    data = request.json
    user_id = get_jwt_identity()
    
    msg = EmailMessage()
    msg.set_content(data.get('body', ''))
    msg['Subject'] = data.get('subject', 'No Subject')
    msg['From'] = "work-email@yourcompany.com"
    msg['To'] = data.get('receiver')

    try:
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login("work-email@yourcompany.com", "your-app-password")
            smtp.send_message(msg)

        new_email = Email(
            user_id=user_id, 
            receiver=data['receiver'], 
            subject=data['subject'],
            folder='sent'
        )
        db.session.add(new_email)
        db.session.commit()
        return jsonify({"message": "Email sent successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@emails_bp.route("/list/<folder>", methods=["GET"])
@jwt_required()
def list_emails(folder):
    user_id = get_jwt_identity()
    emails = Email.query.filter_by(user_id=user_id, folder=folder).all()
    
    return jsonify([{
        "id": e.id,
        "subject": e.subject,
        "receiver": e.receiver,
        "created_at": e.created_at
    } for e in emails]), 200