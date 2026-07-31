from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from extensions import db
from models import JobOpening, Candidate
from utils.permissions import get_current_user, get_role, ADMIN_ROLES

recruitment_bp = Blueprint('recruitment', __name__)


# Public - external candidates submit applications without a DigitalDose
# account, so this route intentionally has NO @jwt_required().
@recruitment_bp.route('/applications', methods=['POST'])
def handle_application():
    try:
        data = request.form
        job = JobOpening.query.filter_by(title=data.get('role')).first()
        job_id = job.id if job else None

        new_candidate = Candidate(
            name=data.get('name'),
            email=data.get('email'),
            phone=data.get('contact'),
            status='applied',
            job_id=job_id,
            source='Web Portal'
        )

        db.session.add(new_candidate)
        db.session.commit()

        files = request.files.getlist('files')
        for file in files:
            print(f"Processing uploaded file: {file.filename}")

        return jsonify({"message": "Application submitted successfully"}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Server error", "error": str(e)}), 500


# Everything below is internal recruiting/HR data - admin/hr only.
# None of these had ANY authentication before.

@recruitment_bp.route('/recruitment/stats', methods=['GET'])
@jwt_required()
def get_recruitment_stats():
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    jobs = JobOpening.query.all()
    stats = []
    for job in jobs:
        counts = {
            "id": job.id,
            "title": job.title,
            "applications": Candidate.query.filter_by(job_id=job.id).count(),
            "applied": Candidate.query.filter_by(job_id=job.id, status='applied').count(),
            "phone_screen": Candidate.query.filter_by(job_id=job.id, status='phone_screen').count(),
            "interview": Candidate.query.filter_by(job_id=job.id, status='interview').count(),
            "hired": Candidate.query.filter_by(job_id=job.id, status='hired').count(),
            "rejected": Candidate.query.filter_by(job_id=job.id, status='rejected').count(),
        }
        stats.append(counts)
    return jsonify(stats), 200


@recruitment_bp.route('/recruitment/dashboard-stats', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    return jsonify({
        "total_openings": JobOpening.query.count(),
        "total_applications": Candidate.query.count(),
        "total_hired": Candidate.query.filter_by(status='hired').count(),
        "total_rejected": Candidate.query.filter_by(status='rejected').count(),
        "new_applications": Candidate.query.filter_by(status='applied').count(),
        "shortlisted": Candidate.query.filter(Candidate.status.in_(['phone_screen', 'interview'])).count()
    }), 200


@recruitment_bp.route('/recruitment/dashboard-extra', methods=['GET'])
@jwt_required()
def get_dashboard_extra():
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    interviews = db.session.query(Candidate, JobOpening.title).join(JobOpening, Candidate.job_id == JobOpening.id).filter(Candidate.status.in_(['interview', 'phone_screen'])).all()

    interview_list = []
    for c, title in interviews:
        interview_list.append({
            "name": c.name,
            "job_title": title,
            "date": c.interview_time.strftime("%d-%m-%Y") if c.interview_time else "29-06-2026",
            "status": c.status.replace('_', ' ').title(),
            "meeting_status": getattr(c, 'meeting_status', 'Pending'),
            "meeting_platform": getattr(c, 'meeting_platform', 'Google Meet')
        })

    jobs = JobOpening.query.all()
    job_list = [{
        "id": job.id,
        "title": job.title,
        "applications": Candidate.query.filter_by(job_id=job.id).count()
    } for job in jobs]

    return jsonify({"interviews": interview_list, "jobs": job_list}), 200


@recruitment_bp.route('/recruitment/chart-data', methods=['GET'])
@jwt_required()
def get_chart_data():
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    status_data = db.session.query(Candidate.status, db.func.count(Candidate.id)).group_by(Candidate.status).all()
    status_payload = [{"name": s[0].replace('_', ' ').title(), "value": s[1]} for s in status_data]
    source_data = db.session.query(Candidate.source, db.func.count(Candidate.id)).group_by(Candidate.source).all()
    source_payload = [{"name": s[0] if s[0] else "Direct", "value": s[1]} for s in source_data]
    return jsonify({"status": status_payload, "sources": source_payload}), 200


@recruitment_bp.route('/recruitment/candidates', methods=['GET'])
@jwt_required()
def get_candidates():
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    status_filter = request.args.get('status')
    query = db.session.query(Candidate, JobOpening.title).join(JobOpening, Candidate.job_id == JobOpening.id)

    if status_filter and status_filter != 'all':
        query = query.filter(Candidate.status == status_filter)

    results = query.all()
    candidate_list = [{
        "id": c.Candidate.id,
        "job_id": c.Candidate.job_id,
        "name": c.Candidate.name,
        "email": c.Candidate.email,
        "phone": c.Candidate.phone,
        "status": c.Candidate.status,
        "job_title": c.title,
        "source": c.Candidate.source,
        "meeting_status": getattr(c.Candidate, 'meeting_status', 'Pending'),
        "meeting_platform": getattr(c.Candidate, 'meeting_platform', 'Google Meet')
    } for c in results]

    return jsonify(candidate_list), 200


@recruitment_bp.route('/recruitment/candidates/<int:id>', methods=['GET'])
@jwt_required()
def get_candidate(id):
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    candidate = Candidate.query.get_or_404(id)
    job = JobOpening.query.get(candidate.job_id) if candidate.job_id else None
    return jsonify({"id": candidate.id, "name": candidate.name, "email": candidate.email, "phone": candidate.phone, "status": candidate.status, "job_id": candidate.job_id, "job_title": job.title if job else None, "source": candidate.source, "meeting_status": getattr(candidate, 'meeting_status', 'Pending'), "meeting_platform": getattr(candidate, 'meeting_platform', 'Google Meet')}), 200


@recruitment_bp.route('/recruitment/candidates/<int:id>', methods=['PUT'])
@jwt_required()
def update_candidate(id):
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    candidate = Candidate.query.get_or_404(id)
    data = request.json
    candidate.name = data.get('name', candidate.name)
    candidate.email = data.get('email', candidate.email)
    candidate.status = data.get('status', candidate.status)
    candidate.source = data.get('source', candidate.source)
    candidate.meeting_status = data.get('meeting_status', candidate.meeting_status)
    candidate.meeting_platform = data.get('meeting_platform', candidate.meeting_platform)
    db.session.commit()
    return jsonify({"message": "Candidate updated successfully"}), 200


@recruitment_bp.route('/recruitment/candidates/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_candidate(id):
    user, user_id = get_current_user()
    if get_role(user) not in ADMIN_ROLES:
        return jsonify({"error": "Unauthorized"}), 403

    candidate = Candidate.query.get_or_404(id)
    db.session.delete(candidate)
    db.session.commit()
    return jsonify({"message": "Candidate deleted successfully"}), 200