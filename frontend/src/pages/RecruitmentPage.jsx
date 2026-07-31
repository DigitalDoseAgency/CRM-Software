import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRecruitmentStats, getDashboardStats, getDashboardExtra } from '../api/recruitment';
import api from '../api/axiosConfig';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { CreditCard } from 'lucide-react'; // Added this icon to indicate interactivity
import "../styles/account-detail.css";

const RecruitmentPage = () => {
  const [stats, setStats] = useState([]);
  const [dash, setDash] = useState({});
  const [extra, setExtra] = useState({ interviews: [], jobs: [] });
  const [chartData, setChartData] = useState({ status: [], sources: [] });
  const [loading, setLoading] = useState(true);
  const [cardLoading, setCardLoading] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, dashRes, chartRes, extraRes] = await Promise.all([
        getRecruitmentStats(),
        getDashboardStats(),
        api.get('/api/recruitment/chart-data'),
        getDashboardExtra()
      ]);
      setStats(statsRes.data);
      setDash(dashRes.data);
      setChartData(chartRes.data);
      setExtra(extraRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getPlatformColor = (platform) => {
    switch (platform) {
      case 'Zoom': return '#2D8CFF';
      case 'Microsoft Teams': return '#6264A7';
      case 'On-venue': return '#10B981';
      default: return '#6b7280';
    }
  };

  const handleCardClick = (idx, filter) => {
    setCardLoading(idx);
    if (filter === 'openings') {
      navigate('/jobs', { state: { jobs: extra.jobs } });
    } else {
      navigate(`/candidates?status=${filter}`);
    }
    setTimeout(() => setCardLoading(null), 1000);
  };

  const formatCount = (count) => `${count} ${count === 1 ? 'Candidate' : 'Candidates'}`;

  if (loading) {
    return (
      <div className="crm-page" style={{ padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '70vh' }}>
        <div style={{ width: '40px', height: '40px', border: '4px solid var(--red-light)', borderTop: '4px solid var(--red)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', marginBottom: '15px' }}></div>
        <p style={{ fontFamily: 'Syne, sans-serif', fontWeight: '700', color: 'var(--red)', letterSpacing: '0.05em' }}>Loading...</p>
      </div>
    );
  }

  return (
    <div className="crm-page" style={{ padding: '20px' }}>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
        {[
          { label: "Total Openings", val: dash.total_openings, filter: 'openings' },
          { label: "Total Applications", val: dash.total_applications, filter: 'all' },
          { label: "Total Hired", val: dash.total_hired, filter: 'hired' },
          { label: "Total Rejected", val: dash.total_rejected, filter: 'rejected' }
        ].map((item, idx) => (
          <div key={idx} className="crm-card" onClick={() => handleCardClick(idx, item.filter)} style={{ 
            position: 'relative',
            padding: '24px', 
            borderRadius: '12px', 
            background: 'var(--red-light)', 
            border: '1px solid var(--red-border)', 
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            cursor: 'pointer'
          }}>
            {cardLoading === idx && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', zIndex: 10 }}>
                <div className="ad-spinner" />
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>{item.label}</h4>
              <CreditCard size={16} color="#6b7280" /> {/* Added Icon here */}
            </div>
            <p style={{ fontSize: '24px', fontWeight: '800', color: '#111827', margin: 0 }}>{item.val || 0}</p>
          </div>
        ))}
      </div>

      
      <div className="crm-card" style={{ padding: '24px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
        <h3 style={{ marginBottom: '20px' }}>Total Applications</h3>
        <table className="dh-table" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 12px' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: '#6b7280', fontSize: '13px' }}>
              <th style={{ paddingLeft: '10px', width: '20%' }}>Jobs</th>
              <th>Applied</th><th>Phone Screen</th><th>Interview</th><th>Hired</th><th>Rejected</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((row) => (
              <tr key={row.id} style={{ background: '#fafafa', borderRadius: '8px' }}>
                <td style={{ padding: '16px 10px', fontWeight: '600' }}>{row.title}</td>
                <td><div className="badge-applied" style={{ display: 'inline-block', padding: '6px 12px', borderRadius: '6px', background: '#1f2937', color: '#fff', fontSize: '12px', fontWeight: '500' }}>{formatCount(row.applied)}</div></td>
                <td><div className="badge-screen" style={{ display: 'inline-block', padding: '6px 12px', borderRadius: '6px', background: '#fbbf24', color: '#000', fontSize: '12px', fontWeight: '500' }}>{formatCount(row.phone_screen)}</div></td>
                <td><div className="badge-interview" style={{ display: 'inline-block', padding: '6px 12px', borderRadius: '6px', background: '#3b82f6', color: '#fff', fontSize: '12px', fontWeight: '500' }}>{formatCount(row.interview)}</div></td>
                <td><div className="badge-hired" style={{ display: 'inline-block', padding: '6px 12px', borderRadius: '6px', background: '#10b981', color: '#fff', fontSize: '12px', fontWeight: '500' }}>{formatCount(row.hired)}</div></td>
                <td><div className="badge-rejected" style={{ display: 'inline-block', padding: '6px 12px', borderRadius: '6px', background: '#ef4444', color: '#fff', fontSize: '12px', fontWeight: '500' }}>{formatCount(row.rejected)}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div className="crm-card" style={{ padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', background: '#ffffff' }}>
          <h3>Today's Interview</h3>
          {extra.interviews.map((i, idx) => (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #f9f9f9' }}>
              <div>
                <p style={{ fontWeight: 700 }}>{i.name}</p>
                <p style={{ fontSize: '11px', color: getPlatformColor(i.meeting_platform), fontWeight: '600' }}>
                  {i.job_title} • {i.meeting_platform}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '12px' }}>{i.date}</p>
                <p style={{ fontSize: '11px', color: '#f59e0b', fontWeight: '600' }}>● {i.meeting_status}</p>
              </div>
            </div>
          ))}
        </div>
        
        <div className="crm-card" style={{ padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', background: '#ffffff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3 style={{ margin: 0 }}>Open Jobs</h3>
            <button 
              className="ad-edit-btn" 
              style={{ padding: '4px 12px', fontSize: '12px' }}
              onClick={() => navigate('/jobs', { state: { jobs: extra.jobs } })}
            >
              Manage All Jobs
            </button>
          </div>
          {extra.jobs.map((j, idx) => (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #f9f9f9' }}>
              <p style={{ fontWeight: 700, margin: 0 }}>{j.title}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="crm-card" style={{ padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <h3>Application Sources</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={chartData.sources} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100}>
                  {chartData.sources.map((entry, index) => <Cell key={index} fill={['#2e86de', '#f39c12', '#27ae60', '#c0392b', '#5a6cea'][index % 5]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3>Applications Status</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={chartData.status} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100}>
                  {chartData.status.map((entry, index) => <Cell key={index} fill={['#1f2937', '#fbbf24', '#3b82f6', '#10b981', '#ef4444'][index % 5]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecruitmentPage;