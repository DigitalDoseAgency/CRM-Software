import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api/axiosConfig';

const CandidatesPage = () => {
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status');
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/recruitment/candidates?status=${status || 'all'}`);
        setCandidates(res.data);
      } catch (error) {
        console.error("Failed to fetch candidates:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCandidates();
  }, [status]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '60vh', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ 
          width: '50px', height: '50px', 
          border: '5px solid #f3f3f3', borderTop: '5px solid #ef4444', 
          borderRadius: '50%', animation: 'spin 1s linear infinite' 
        }}></div>
        <p style={{ marginTop: '20px', fontWeight: '600', color: '#6b7280' }}>Loading candidates...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="crm-page" style={{ padding: '24px' }}>
      <button className="ad-edit-btn" onClick={() => navigate(-1)} style={{ marginBottom: '20px' }}>← Back</button>
      
      <h2 style={{ marginBottom: '20px' }}>{status ? status.charAt(0).toUpperCase() + status.slice(1) : 'All'} Candidates</h2>
      
      <div className="crm-card" style={{ padding: '20px', borderRadius: '12px', background: '#ffffff', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <table className="dh-table" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 12px' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: '#6b7280', fontSize: '13px' }}>
              <th style={{ padding: '10px' }}>Name</th>
              <th>Email</th>
              <th>Applied Job</th>
              <th>Status</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c) => (
              <tr key={c.id} style={{ background: '#fafafa', borderRadius: '8px' }}>
                <td style={{ padding: '16px 10px', fontWeight: '600' }}>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.job_title || `Job ID ${c.job_id || 'N/A'}`}</td>
                <td><span style={{ padding: '4px 8px', borderRadius: '4px', background: '#e5e7eb', fontSize: '12px' }}>{c.status}</span></td>
                <td>{c.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CandidatesPage;