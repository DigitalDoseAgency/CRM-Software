import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import "../styles/account-detail.css";

const JobsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  // Fallback to empty array if no state is passed
  const jobs = location.state?.jobs || [];

  return (
    <div className="crm-page" style={{ padding: '24px' }}>
      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#111827' }}>All Open Jobs</h2>
        <button 
          className="ad-edit-btn" 
          onClick={() => navigate('/recruitment')}
          style={{ padding: '8px 16px' }}
        >
          Back to Dashboard
        </button>
      </div>

      {/* Structured Table for Professional UI */}
      <div className="crm-card" style={{ padding: '24px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', background: '#ffffff' }}>
        <table className="dh-table" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 12px' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: '#6b7280', fontSize: '13px' }}>
              <th style={{ paddingLeft: '16px' }}>Job Title</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {jobs.length > 0 ? (
              jobs.map((job, idx) => (
                <tr key={idx} style={{ background: '#fafafa', borderRadius: '8px' }}>
                  <td style={{ padding: '16px', fontWeight: '600', color: '#111827' }}>
                    {job.title}
                  </td>
                  <td style={{ padding: '16px' }}>
                    <span style={{ padding: '4px 10px', borderRadius: '6px', background: '#d1fae5', color: '#065f46', fontSize: '12px', fontWeight: '500' }}>
                      Active
                    </span>
                  </td>
                  <td style={{ padding: '16px' }}>
                    <button 
                      className="ad-edit-btn" 
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      // Pass job title in state so JobDetail knows which requirements to show
                      onClick={() => navigate(`/jobs/${idx}`, { state: { title: job.title, applications: job.applications, jobId: job.id } })}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
                  No open jobs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default JobsPage;