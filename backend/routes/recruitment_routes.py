from flask import Blueprint, jsonify, request
from extensions import db
from models import JobOpening, Candidate

recruitment_bp = Blueprint('recruitment', __name__)

@recruitment_bp.route('/recruitment/stats', methods=['GET'])
def get_recruitment_stats():
    # Fetching jobs and aggregating counts based on candidate statuses
    jobs = JobOpening.query.all()
    stats = []
    for job in jobs:
        counts = {
            "id": job.id,
            "title": job.title,
            "applied": Candidate.query.filter_by(job_id=job.id, status='applied').count(),
            "phone_screen": Candidate.query.filter_by(job_id=job.id, status='phone_screen').count(),
            "interview": Candidate.query.filter_by(job_id=job.id, status='interview').count(),
            "hired": Candidate.query.filter_by(job_id=job.id, status='hired').count(),
            "rejected": Candidate.query.filter_by(job_id=job.id, status='rejected').count(),
        }
        stats.append(counts)
    return jsonify(stats), 200

@recruitment_bp.route('/recruitment/dashboard-stats', methods=['GET'])
def get_dashboard_stats():
    # Endpoint for the summary cards
    return jsonify({
        "total_openings": JobOpening.query.count(),
        "total_applications": Candidate.query.count(),
        "total_hired": Candidate.query.filter_by(status='hired').count(),
        "total_rejected": Candidate.query.filter_by(status='rejected').count(),
        "new_applications": Candidate.query.filter_by(status='applied').count(),
        "shortlisted": Candidate.query.filter(Candidate.status.in_(['phone_screen', 'interview'])).count()
    }), 200

@recruitment_bp.route('/recruitment/chart-data', methods=['GET'])
def get_chart_data():
    # Application Status Data
    status_data = db.session.query(Candidate.status, db.func.count(Candidate.id)).group_by(Candidate.status).all()
    status_payload = [{"name": s[0].replace('_', ' ').title(), "value": s[1]} for s in status_data]
    
    # Application Sources Data
    source_data = db.session.query(Candidate.source, db.func.count(Candidate.id)).group_by(Candidate.source).all()
    source_payload = [{"name": s[0] if s[0] else "Direct", "value": s[1]} for s in source_data]
    
    return jsonify({"status": status_payload, "sources": source_payload}), 200

@recruitment_bp.route('/recruitment/candidates', methods=['GET'])
def get_candidates():
    status_filter = request.args.get('status')
    query = Candidate.query
    if status_filter and status_filter != 'all':
        query = query.filter_by(status=status_filter)
    candidates = query.all()
    candidate_list = [{
        "id": c.id,
        "name": c.name,
        "email": c.email,
        "phone": c.phone,
        "status": c.status,
        "job_id": c.job_id,
        "source": c.source
    } for c in candidates]
    return jsonify(candidate_list), 200

@recruitment_bp.route('/recruitment/candidates/<int:id>', methods=['GET'])
def get_candidate(id):
    candidate = Candidate.query.get_or_404(id)
    return jsonify({
        "id": candidate.id,
        "name": candidate.name,
        "email": candidate.email,
        "phone": candidate.phone,
        "status": candidate.status,
        "job_id": candidate.job_id,
        "source": candidate.source
    }), 200

@recruitment_bp.route('/recruitment/candidates/<int:id>', methods=['PUT'])
def update_candidate(id):
    candidate = Candidate.query.get_or_404(id)
    data = request.json
    candidate.name = data.get('name', candidate.name)
    candidate.email = data.get('email', candidate.email)
    candidate.status = data.get('status', candidate.status)
    candidate.source = data.get('source', candidate.source)
    db.session.commit()
    return jsonify({"message": "Candidate updated successfully"}), 200

@recruitment_bp.route('/recruitment/candidates/<int:id>', methods=['DELETE'])
def delete_candidate(id):
    candidate = Candidate.query.get_or_404(id)
    db.session.delete(candidate)
    db.session.commit()
    return jsonify({"message": "Candidate deleted successfully"}), 200