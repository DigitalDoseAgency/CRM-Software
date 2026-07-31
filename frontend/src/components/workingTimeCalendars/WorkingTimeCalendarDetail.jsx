import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getWorkingTimeCalendar,
  deleteWorkingTimeCalendar,
  addException,
  deleteException,
} from "../../api/workingTimeCalendars";
import { useCurrentUser, isAdminRole } from "../../hooks/useCurrentUser";
import { DAYS, formatDate, formatSlots } from "./wtcUtils";

const WorkingTimeCalendarDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const canManage = isAdminRole(user?.role);

  const [calendar, setCalendar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showExceptionForm, setShowExceptionForm] = useState(false);
  const [excForm, setExcForm] = useState({ type: "Non-working", date_start: "", date_end: "", name: "" });

  const load = () => {
    getWorkingTimeCalendar(id)
      .then((res) => setCalendar(res.data))
      .catch(() => setCalendar(null))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this calendar?")) return;
    await deleteWorkingTimeCalendar(id);
    navigate("/working-time-calendars");
  };

  const handleAddException = async () => {
    if (!excForm.date_start || !excForm.date_end) return;
    await addException(id, excForm);
    setExcForm({ type: "Non-working", date_start: "", date_end: "", name: "" });
    setShowExceptionForm(false);
    load();
  };

  const handleDeleteException = async (exceptionId) => {
    await deleteException(id, exceptionId);
    load();
  };

  if (loading) {
    return <div className="td-loading"><div className="td-spinner" />Loading...</div>;
  }

  if (!calendar) {
    return (
      <div className="td-loading">
        <p>Calendar not found.</p>
        <button onClick={() => navigate("/working-time-calendars")}>Back to Calendars</button>
      </div>
    );
  }

  return (
    <div className="cv-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={() => navigate("/working-time-calendars")}>
          Working Time Calendars
        </button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{calendar.name}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{calendar.name}</h2>
        {canManage && (
          <div className="crm-actions">
            <button className="btn-primary" onClick={() => navigate(`/working-time-calendars/${id}/edit`)}>Edit</button>
            <button className="btn-outline" onClick={handleDelete}>Delete</button>
          </div>
        )}
      </div>

      <div className="cv-layout">
        <div className="cv-main-col">
          <div className="cv-card">
            <div className="cv-grid">
              <div className="cv-field">
                <span className="cv-label">Time Zone</span>
                <span className="cv-value">{calendar.time_zone || "UTC"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Is Default</span>
                <span className="cv-value">{calendar.is_default ? "Yes" : "No"}</span>
              </div>
              <div className="cv-field cv-field-full">
                <span className="cv-label">Description</span>
                <span className={`cv-value ${!calendar.description ? "cv-muted" : ""}`}>
                  {calendar.description || "None"}
                </span>
              </div>
            </div>
          </div>

          {/* Schedule grid — mirrors the EspoCRM Mon/Tue/... layout */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-green" />
              <h3>Workday Schedule</h3>
            </div>
            <div className="wtc-schedule-grid">
              {DAYS.map((d) => (
                <div key={d.key} className="wtc-schedule-row">
                  <span className={`wtc-day-check ${calendar[`${d.key}_enabled`] ? "is-on" : ""}`}>
                    {calendar[`${d.key}_enabled`] ? "✓" : ""}
                  </span>
                  <span className="wtc-day-label">{d.label}</span>
                  <span className="wtc-day-slots">
                    {calendar[`${d.key}_enabled`] ? formatSlots(calendar[`${d.key}_schedule`]) : "--"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Exceptions */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-pink" />
              <h3>Exceptions</h3>
              {calendar.exceptions?.length > 0 && (
                <span className="cv-section-count">{calendar.exceptions.length}</span>
              )}
              {canManage && (
                <button className="btn-outline wtc-add-exc-btn" onClick={() => setShowExceptionForm((v) => !v)}>
                  + Add
                </button>
              )}
            </div>

            {canManage && showExceptionForm && (
              <div className="wtc-exc-form">
                <select value={excForm.type} onChange={(e) => setExcForm({ ...excForm, type: e.target.value })}>
                  <option value="Non-working">Non-working</option>
                  <option value="Working">Working</option>
                </select>
                <input type="date" value={excForm.date_start} onChange={(e) => setExcForm({ ...excForm, date_start: e.target.value })} />
                <input type="date" value={excForm.date_end} onChange={(e) => setExcForm({ ...excForm, date_end: e.target.value })} />
                <input placeholder="Name (e.g. Holiday)" value={excForm.name} onChange={(e) => setExcForm({ ...excForm, name: e.target.value })} />
                <button className="btn-primary" onClick={handleAddException}>Save</button>
              </div>
            )}

            {(!calendar.exceptions || calendar.exceptions.length === 0) ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="cv-related-list">
                {calendar.exceptions.map((exc) => (
                  <div key={exc.id} className="cv-related-row wtc-exc-row">
                    <span className={`badge ${exc.type === "Working" ? "badge-active" : "badge-planned"}`}>{exc.type}</span>
                    <span className="cv-related-sub">{formatDate(exc.date_start)} – {formatDate(exc.date_end)}</span>
                    <span className="cv-related-name">{exc.name || "--"}</span>
                    {canManage && (
                      <button className="btn-outline" onClick={() => handleDeleteException(exc.id)}>Remove</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="cv-side-col">
          <div className="cv-sidebar">
            <div className="cv-field">
              <span className="cv-label">Created By</span>
              <span className="cv-value">{calendar.created_by || "--"}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Created At</span>
              <span className="cv-value">{formatDate(calendar.created_at)}</span>
            </div>
          </div>

          <div className="cv-sidebar">
            <div className="cv-section-head">
              <h3>Users</h3>
            </div>
            {(!calendar.user_details || calendar.user_details.length === 0) ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              calendar.user_details.map((u) => (
                <div key={u.id} className="link" style={{ display: "block", marginBottom: 6 }} onClick={() => navigate(`/users/${u.id}`)}>
                  {u.fullname}
                </div>
              ))
            )}
          </div>

          <div className="cv-sidebar">
            <div className="cv-section-head">
              <h3>Teams</h3>
            </div>
            {(!calendar.team_details || calendar.team_details.length === 0) ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              calendar.team_details.map((t) => (
                <div key={t.id} className="link" style={{ display: "block", marginBottom: 6 }} onClick={() => navigate(`/teams/${t.id}`)}>
                  {t.name}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkingTimeCalendarDetail;