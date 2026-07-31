import { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { getCalls } from '../../api/calls';
import '../../styles/call-center-dashboard.css';

const STATUS_COLORS = {
  Planned: '#c0392b',
  Held: '#8b1e1e',
  'Not Held': '#d98a72',
};

const DIRECTION_COLORS = {
  Outbound: '#c0392b',
  Inbound: '#f59e0b',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatDateKey = (value) => {
  if (!value) return 'Unknown';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Unknown';
  return `${MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
};

const formatDisplayDate = (value) => {
  if (!value) return '--';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const getInitials = (name) => {
  if (!name) return 'CC';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
};

const CallCenterDashboard = () => {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchCalls = async () => {
      try {
        setLoading(true);
        const response = await getCalls();
        if (active) {
          setCalls(Array.isArray(response.data) ? response.data : []);
        }
      } catch (error) {
        console.error('Failed to load call center data:', error);
        if (active) setCalls([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchCalls();

    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    const totalCalls = calls.length;
    const planned = calls.filter((call) => call.status === 'Planned').length;
    const held = calls.filter((call) => call.status === 'Held').length;
    const notHeld = calls.filter((call) => call.status === 'Not Held').length;
    const uniqueAccounts = new Set(calls.map((call) => call.parent_name).filter(Boolean)).size;
    const assignedUsers = new Set(calls.map((call) => call.assigned_user).filter(Boolean)).size;
    const completionRate = totalCalls ? Math.round((held / totalCalls) * 100) : 0;

    return { totalCalls, planned, held, notHeld, uniqueAccounts, assignedUsers, completionRate };
  }, [calls]);

  const callsByStatus = useMemo(() => {
    const groups = ['Planned', 'Held', 'Not Held'].map((status) => ({ name: status, value: 0 }));
    calls.forEach((call) => {
      const item = groups.find((entry) => entry.name === call.status);
      if (item) item.value += 1;
    });
    return groups;
  }, [calls]);

  const callsByMonth = useMemo(() => {
    const buckets = new Map();
    calls.forEach((call) => {
      const key = formatDateKey(call.date_start || call.created_at);
      buckets.set(key, (buckets.get(key) || 0) + 1);
    });

    return Array.from(buckets.entries())
      .map(([month, value]) => ({ month, value }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }, [calls]);

  const callsByOwner = useMemo(() => {
    const buckets = new Map();
    calls.forEach((call) => {
      const owner = call.assigned_user || call.parent_name || 'Unassigned';
      buckets.set(owner, (buckets.get(owner) || 0) + 1);
    });

    return Array.from(buckets.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [calls]);

  const recentCalls = useMemo(() => {
    return [...calls]
      .sort((a, b) => new Date(b.created_at || b.date_start || 0) - new Date(a.created_at || a.date_start || 0))
      .slice(0, 6);
  }, [calls]);

  if (loading) {
    return (
      <div className="call-center-dashboard call-center-dashboard--loading">
        <div className="ccd-spinner" />
        <p>Loading call center data...</p>
      </div>
    );
  }

  return (
    <div className="call-center-dashboard">
      <div className="ccd-summary-grid">
        <div className="ccd-summary-card">
          <span className="ccd-summary-label">Calls today</span>
          <strong>{summary.totalCalls}</strong>
          <p>All accessible calls from your CRM.</p>
        </div>
        <div className="ccd-summary-card">
          <span className="ccd-summary-label">Planned</span>
          <strong>{summary.planned}</strong>
          <p>Pending follow-ups and scheduled outreach.</p>
        </div>
        <div className="ccd-summary-card">
          <span className="ccd-summary-label">Held</span>
          <strong>{summary.held}</strong>
          <p>Completed conversations.</p>
        </div>
        <div className="ccd-summary-card">
          <span className="ccd-summary-label">Not Held</span>
          <strong>{summary.notHeld}</strong>
          <p>Missed or failed connections.</p>
        </div>
      </div>

      <div className="ccd-layout">
        <div className="ccd-main-card ccd-list-card">
          <div className="ccd-card-head">
            <div>
              <h3>My Calls</h3>
              <p>Most recent call records from the calls table.</p>
            </div>
          </div>

          <div className="ccd-call-list">
            {recentCalls.length > 0 ? recentCalls.map((call) => (
              <article key={call.id} className="ccd-call-item">
                <div className="ccd-call-avatar">{getInitials(call.name)}</div>
                <div className="ccd-call-body">
                  <div className="ccd-call-topline">
                    <strong>{call.name || 'Untitled Call'}</strong>
                    <span className={`ccd-pill ccd-pill--${(call.status || 'Planned').toLowerCase().replace(/\s+/g, '-')}`}>
                      {call.status || 'Planned'}
                    </span>
                  </div>
                  <div className="ccd-call-meta">
                    <span>{call.parent_name || 'No account'}</span>
                    <span>{call.assigned_user || 'Unassigned'}</span>
                  </div>
                  <div className="ccd-call-footer">
                    <span>{formatDisplayDate(call.date_start)}</span>
                    <span>{call.time_start || '--:--'}</span>
                  </div>
                </div>
              </article>
            )) : (
              <div className="ccd-empty-state">
                <p>No calls available yet.</p>
              </div>
            )}
          </div>
        </div>

        <div className="ccd-side-column">
          <div className="ccd-mini-card ccd-metric-card">
            <h3>Calls by status</h3>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={callsByStatus} layout="vertical" margin={{ top: 20, right: 16, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef2f7" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={72} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 12, 12, 0]}>
                  {callsByStatus.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="ccd-mini-card ccd-metric-card">
            <h3>Calls by month</h3>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={callsByMonth} margin={{ top: 20, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#c0392b" radius={[10, 10, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="ccd-bottom-grid">
        <div className="ccd-mini-card ccd-metric-card ccd-owner-card">
          <h3>Calls by account and user</h3>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={callsByOwner} margin={{ top: 30, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} height={40} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#c0392b" radius={[10, 10, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="ccd-mini-card ccd-pie-card" style={{ paddingTop: '20px' }}>
          <h3>Direction mix</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Outbound', value: calls.filter((call) => call.direction === 'Outbound').length },
                  { name: 'Inbound', value: calls.filter((call) => call.direction === 'Inbound').length },
                ]}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={70}
                innerRadius={40}
                paddingAngle={4}
              >
                {[DIRECTION_COLORS.Outbound, DIRECTION_COLORS.Inbound].map((fill, index) => (
                  <Cell key={index} fill={fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="ccd-legend">
            <span><i className="ccd-dot ccd-dot--red" />Outbound</span>
            <span><i className="ccd-dot ccd-dot--amber" />Inbound</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CallCenterDashboard;