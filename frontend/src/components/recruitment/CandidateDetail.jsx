import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCandidateById, updateCandidate, deleteCandidate } from '../../api/recruitment';
import "../../styles/account-detail.css";

const CandidateDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    getCandidateById(id).then(res => setCandidate(res.data));
  }, [id]);

  if (!candidate) {
    return (
      <div className="ad-loading">
        <div className="ad-spinner" />
        <p>Loading candidates...</p>
      </div>
    );
  }

  const handleSave = async () => {
    await updateCandidate(id, candidate);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this candidate?")) {
      await deleteCandidate(id);
      navigate('/recruitment');
    }
  };

  return (
    <div className="ad-page">
      <div className="ad-scroll">

        {/* Breadcrumb Navigation - Matches AccountDetail.jsx style[cite: 1] */}
        <div className="ad-topbar">
          <div className="ad-breadcrumb">
            <span className="ad-dot" />
            <span className="ad-breadcrumb-link" onClick={() => navigate("/recruitment")}>
              Recruits
            </span>
            <span className="ad-breadcrumb-sep">›</span>
            <span className="ad-breadcrumb-current">{candidate.name || "Loading..."}</span>
          </div>
          <button className="ad-edit-btn" onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? "Cancel" : "Edit"}
          </button>
        </div>

        <div className="ad-content">
          <div className="ad-left">
            <div className="ad-card">
              <h3 className="ad-card-title">Candidate Details</h3>
              {isEditing ? (
                <div className="ad-grid">
                  <div className="ad-field">
                    <label className="ad-label">Name</label>
                    <input value={candidate.name || ''} onChange={e => setCandidate({...candidate, name: e.target.value})} className="ad-comment-input" />
                  </div>
                  <div className="ad-field">
                    <label className="ad-label">Email</label>
                    <input value={candidate.email || ''} onChange={e => setCandidate({...candidate, email: e.target.value})} className="ad-comment-input" />
                  </div>
                  <div className="ad-field">
                    <label className="ad-label">Phone</label>
                    <input value={candidate.phone || ''} onChange={e => setCandidate({...candidate, phone: e.target.value})} className="ad-comment-input" />
                  </div>
                  <div className="ad-field">
                    <label className="ad-label">Status</label>
                    <select value={candidate.status || 'applied'} onChange={e => setCandidate({...candidate, status: e.target.value})} className="ad-comment-input">
                      <option value="applied">Applied</option>
                      <option value="phone_screen">Phone Screen</option>
                      <option value="interview">Interview</option>
                      <option value="hired">Hired</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <button className="ad-edit-btn" onClick={handleSave}>Save</button>
                </div>
              ) : (
                <div className="ad-grid">
                  <div className="ad-field"><span className="ad-label">Name</span><span className="ad-value">{candidate.name}</span></div>
                  <div className="ad-field"><span className="ad-label">Email</span><span className="ad-value">{candidate.email}</span></div>
                  <div className="ad-field"><span className="ad-label">Phone</span><span className="ad-value">{candidate.phone}</span></div>
                  <div className="ad-field"><span className="ad-label">Status</span><span className="ad-value">{candidate.status}</span></div>
                  <div className="ad-field"><span className="ad-label">Source</span><span className="ad-value">{candidate.source}</span></div>
                  <button className="ad-edit-btn" style={{background: '#ef4444', color: '#fff'}} onClick={handleDelete}>Delete</button>
                </div>
              )}
            </div>
          </div>
          
          <div className="ad-right">
             <div className="ad-card">
                <h3 className="ad-card-section-title">History</h3>
                <p className="ad-empty-section">No history yet.</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateDetail;