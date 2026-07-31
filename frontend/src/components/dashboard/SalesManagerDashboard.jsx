import { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getCalls } from '../../api/calls';
import '../../styles/sales-manager-dashboard.css';

const ManagerDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [calls, setCalls] = useState([]);
  const [salesData, setSalesData] = useState({ revenue_by_month: [], my_opportunities: [] });

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        const [callsRes, salesRes] = await Promise.all([
          getCalls(),
          fetch('http://127.0.0.1:5000/api/dashboard/sales', {
            headers: {
              Authorization: 'Bearer ' + localStorage.getItem('token'),
              'Content-Type': 'application/json',
            },
          }),
        ]);

        const salesJson = await salesRes.json();

        if (active) {
          setCalls(Array.isArray(callsRes.data) ? callsRes.data : []);
          setSalesData({
            revenue_by_month: salesJson.revenue_by_month || [],
            my_opportunities: salesJson.my_opportunities || [],
          });
        }
      } catch (error) {
        console.error('Failed to load sales manager data:', error);
        if (active) {
          setCalls([]);
          setSalesData({ revenue_by_month: [], my_opportunities: [] });
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, []);

  const metrics = useMemo(() => {
    const totalCalls = calls.length;
    const held = calls.filter((call) => call.status === 'Held').length;
    const planned = calls.filter((call) => call.status === 'Planned').length;
    const notHeld = calls.filter((call) => call.status === 'Not Held').length;
    const revenue = salesData.revenue_by_month.reduce((sum, item) => sum + (item.amount || 0), 0);
    const stalledDeals = salesData.my_opportunities.filter((opp) => ['Negotiation', 'Proposal'].includes(opp.stage)).length;
    const overdueTouches = calls.filter((call) => call.status !== 'Held').slice(0, 4).length;

    return { totalCalls, held, planned, notHeld, revenue, stalledDeals, overdueTouches };
  }, [calls, salesData]);

  const teamWorkload = useMemo(() => {
    const counts = {};
    calls.forEach((call) => {
      const owner = call.assigned_user || 'Unassigned';
      counts[owner] = (counts[owner] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [calls]);

  const priorityItems = useMemo(() => {
    const overdueCalls = calls
      .filter((call) => call.status !== 'Held')
      .slice(0, 3)
      .map((call) => ({
        type: 'Call',
        title: call.name,
        note: `${call.status || 'Planned'} • ${call.assigned_user || 'Unassigned'}`,
      }));

    const riskyDeals = salesData.my_opportunities
      .filter((opp) => ['Negotiation', 'Proposal'].includes(opp.stage))
      .slice(0, 3)
      .map((opp) => ({
        type: 'Deal',
        title: opp.name,
        note: `${opp.stage} • $${(opp.amount || 0).toLocaleString()}`,
      }));

    return [...overdueCalls, ...riskyDeals].slice(0, 5);
  }, [calls, salesData]);

  if (loading) {
    return (
      <div className="sm-page sm-loading">
        <div className="sm-spinner" />
        <p>Loading sales manager data</p>
      </div>
    );
  }

  return (
    <div className="sm-page">
      <div className="sm-cards">
        <div className="sm-card">
          <span className="sm-label">Revenue</span>
          <strong>${(metrics.revenue / 1000).toFixed(1)}k</strong>
          <p>Monthly revenue total.</p>
        </div>
        <div className="sm-card">
          <span className="sm-label">Stalled Deals</span>
          <strong>{metrics.stalledDeals}</strong>
          <p>Deals stuck in proposal or negotiation.</p>
        </div>
        <div className="sm-card">
          <span className="sm-label">Held Calls</span>
          <strong>{metrics.held}</strong>
          <p>Completed conversations this cycle.</p>
        </div>
        <div className="sm-card">
          <span className="sm-label">Overdue Touches</span>
          <strong>{metrics.overdueTouches}</strong>
          <p>Calls that should be reviewed now.</p>
        </div>
      </div>

      <div className="sm-grid">
        <div className="sm-panel sm-panel-large">
          <div className="sm-panel-head">
            <div>
              <h3>Team Workload</h3>
              <p>Calls assigned by owner.</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={teamWorkload} layout="vertical" margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1d0cb" />
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" width={120} tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#c0392b" radius={[0, 10, 10, 0]} maxBarSize={34} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="sm-panel sm-panel-list">
          <div className="sm-panel-head">
            <div>
              <h3>Manager Priority Queue</h3>
              <p>Deals and calls needing attention.</p>
            </div>
          </div>
          <div className="sm-list">
            {priorityItems.length > 0 ? priorityItems.map((item, index) => (
              <div key={index} className="sm-list-item">
                <div className="sm-list-badge">{item.type}</div>
                <div className="sm-list-content">
                  <strong>{item.title}</strong>
                  <span>{item.note}</span>
                </div>
              </div>
            )) : (
              <div className="sm-empty">No priority items found</div>
            )}
          </div>
        </div>
      </div>

      <div className="sm-footer-grid">
        <div className="sm-panel sm-panel-list">
          <div className="sm-panel-head">
            <div>
              <h3>Revenue Pulse</h3>
              <p>Monthly sales trend for quick management review.</p>
            </div>
          </div>
          <div className="sm-revenue-list">
            {(salesData.revenue_by_month || []).slice(-5).map((item) => (
              <div key={item.month} className="sm-revenue-row">
                <span>{item.month}</span>
                <div className="sm-progress"><i style={{ width: `${Math.min((item.amount || 0) / 3000, 100)}%` }} /></div>
                <strong>${(item.amount || 0).toLocaleString()}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="sm-panel sm-panel-list">
          <div className="sm-panel-head">
            <div>
              <h3>Deal Risk</h3>
              <p>Potential bottlenecks in the pipeline.</p>
            </div>
          </div>
          <div className="sm-risk-grid">
            <div className="sm-risk-card">
              <span>At Risk</span>
              <strong>{metrics.stalledDeals}</strong>
            </div>
            <div className="sm-risk-card">
              <span>Follow-ups</span>
              <strong>{metrics.planned}</strong>
            </div>
            <div className="sm-risk-card">
              <span>Escalations</span>
              <strong>{metrics.notHeld}</strong>
            </div>
            <div className="sm-risk-card">
              <span>Win Activity</span>
              <strong>{metrics.held}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;