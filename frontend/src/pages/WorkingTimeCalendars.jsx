import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getWorkingTimeCalendars, deleteWorkingTimeCalendar } from "../api/workingTimeCalendars";
import { useCurrentUser, isAdminRole } from "../hooks/useCurrentUser";
import "../styles/working-time-calendars.css";

const WorkingTimeCalendars = () => {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const canManage = isAdminRole(user?.role);

  const [calendars, setCalendars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = () => {
    setLoading(true);
    getWorkingTimeCalendars()
      .then((res) => setCalendars(res.data))
      .catch(() => setCalendars([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm("Delete this calendar?")) return;
    await deleteWorkingTimeCalendar(id);
    load();
  };

  const filtered = calendars.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="crm-container">
      <div className="crm-header">
        <div>
          <h2>Working Time Calendars</h2>
          <p className="crm-subtitle">Define workday schedules, holidays, and short days for your teams.</p>
        </div>
        <div className="crm-actions">
          <div className="crm-search-wrap">
            <svg className="crm-search-icon" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <circle cx="11" cy="11" r="8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35" />
            </svg>
            <input className="crm-search" placeholder="Search calendars..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {canManage && (
            <button className="btn-primary" onClick={() => navigate("/working-time-calendars/create")}>
              + Create Calendar
            </button>
          )}
        </div>
      </div>

      <div className="crm-table-card">
        <div className="crm-row header wtc-row">
          <span></span>
          <span>Name</span>
          <span>Time Zone</span>
          <span>Is Default</span>
          <span></span>
        </div>

        {loading ? (
          <div className="table-loading">
            <div className="loading-spinner" />
            Loading calendars...
          </div>
        ) : filtered.length === 0 ? (
          <div className="crm-empty">No working time calendars found.</div>
        ) : (
          filtered.map((c) => (
            <div key={c.id} className="crm-row wtc-row" onClick={() => navigate(`/working-time-calendars/${c.id}`)}>
              <input type="checkbox" onClick={(e) => e.stopPropagation()} />
              <span className="link">{c.name}</span>
              <span className="crm-date">{c.time_zone || "UTC"}</span>
              <span>{c.is_default ? <span className="badge badge-active">Default</span> : "--"}</span>
              {canManage ? (
                <button className="btn-outline wtc-delete-btn" onClick={(e) => handleDelete(e, c.id)}>Delete</button>
              ) : (
                <span></span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default WorkingTimeCalendars;