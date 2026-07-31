import React, { useEffect, useState } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';

const SalesDashboard = () => {
  const [data, setData] = useState({ 
    revenue_by_month: [], 
    source_data: [], 
    my_opportunities: [],
    my_leads: []
  });
  const [loading, setLoading] = useState(true);

  // CRM theme palette
  const BAR_COLOR = '#c0392b';
  const PIE_COLORS = ['#c0392b', '#d98a72', '#4a0e0e', '#e8734a', '#8b1e1e', '#dc2626'];

  useEffect(() => {
    fetch("http://127.0.0.1:5000/api/dashboard/sales", {
      headers: { 
        "Authorization": "Bearer " + localStorage.getItem("token"),
        "Content-Type": "application/json"
      }
    })
    .then(res => res.json())
    .then(result => {
      setData({
        revenue_by_month: result.revenue_by_month || [],
        source_data: result.source_data || [],
        my_opportunities: result.my_opportunities || [],
        my_leads: result.my_leads || []
      });
      setLoading(false);
    })
    .catch(err => {
      console.error("Error fetching sales dashboard data:", err);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '320px', background: '#f4f6fb' }}>
        <div style={{
          width: '42px',
          height: '42px',
          border: '4px solid #f8d9d4',
          borderTopColor: '#c0392b',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <p style={{ marginTop: '12px', color: '#c0392b', fontSize: '13px', fontWeight: 700, letterSpacing: '0.02em' }}>
          Loading sales data
        </p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '14px', background: '#f4f6fb' }}>
      
      {/* Top Section: Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '14px' }}>
        
        {/* Revenue Chart */}
        <div className="crm-card" style={{ padding: '16px', borderRadius: '14px', background: '#fff', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)' }}>
          <h3 style={{ marginBottom: '14px', fontFamily: 'Nunito, sans-serif', color: '#111827', fontSize: '16px' }}>Revenue by month</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.revenue_by_month || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1d0cb" />
              <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(value) => `$${value/1000}k`} />
              <Tooltip cursor={{fill: '#fff1ef'}} />
              <Bar dataKey="amount" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={50} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Opportunities Pie Chart */}
        <div className="crm-card" style={{ padding: '16px', borderRadius: '14px', background: '#fff', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)' }}>
          <h3 style={{ marginBottom: '14px', fontFamily: 'Nunito, sans-serif', color: '#111827', fontSize: '16px' }}>Opportunities by Lead Source</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data.source_data || []} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={4}>
                {(data.source_data || []).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} stroke="#fff" strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Section: Side-by-Side Lists (Scrollable) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
        
        {/* My Opportunities List */}
        <div className="crm-card" style={{ padding: '16px', borderRadius: '14px', background: '#fff', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)', height: '340px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '14px', fontFamily: 'Nunito, sans-serif', color: '#111827', fontSize: '16px' }}>My Opportunities</h3>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {(data.my_opportunities || []).map((opp) => (
              <div key={opp.id} style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                padding: '12px', 
                borderBottom: '1px solid #fdecea',
                borderRadius: '10px',
                background: '#fff7f6',
                marginBottom: '8px'
              }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '13px', color: '#1f2937' }}>{opp.name}</strong>
                  <span style={{ fontSize: '11px', color: '#c0392b', fontWeight: 700 }}>Stage: {opp.stage}</span>
                </div>
                <div style={{ fontWeight: '800', color: '#111827', fontSize: '14px' }}>
                  ${(opp.amount || 0).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* My Leads List */}
        <div className="crm-card" style={{ padding: '16px', borderRadius: '14px', background: '#fff', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)', height: '340px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '14px', fontFamily: 'Nunito, sans-serif', color: '#111827', fontSize: '16px' }}>My Leads</h3>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {(data.my_leads || []).map((lead) => (
              <div key={lead.id} style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                padding: '12px', 
                borderBottom: '1px solid #fdecea',
                borderRadius: '10px',
                background: '#fff7f6',
                marginBottom: '8px'
              }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '13px', color: '#1f2937' }}>{lead.name}</strong>
                  <span style={{ fontSize: '11px', color: '#c0392b', fontWeight: 700 }}>Status: {lead.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesDashboard;