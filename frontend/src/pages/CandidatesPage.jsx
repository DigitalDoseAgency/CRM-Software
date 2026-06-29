import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axiosConfig';

const CandidatesPage = () => {
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status');
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        setLoading(true);
        // This hits the backend route we updated earlier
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

  if (loading) return <div style={{ padding: '20px' }}>Loading candidates...</div>;

  return (
    <div className="crm-page" style={{ padding: '20px' }}>
      <h2>{status ? status.charAt(0).toUpperCase() + status.slice(1) : 'All'} Candidates</h2>
      <div className="crm-card" style={{ padding: '20px', borderRadius: '12px' }}>
        <table className="dh-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid #eee' }}>
              <th style={{ padding: '10px' }}>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c) => (
              <tr key={c.id} style={{ borderBottom: '1px solid #f9f9f9' }}>
                <td style={{ padding: '10px' }}>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.status}</td>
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