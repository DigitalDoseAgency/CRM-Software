import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getWorkingTimeCalendar, updateWorkingTimeCalendar } from "../../api/workingTimeCalendars";
import { useCurrentUser, isAdminRole } from "../../hooks/useCurrentUser";
import { DAYS, parseSlotsInput, slotsToInput } from "./wtcUtils";

const buildDayState = (calendar) => {
  const state = {};
  DAYS.forEach((d) => {
    state[`${d.key}_enabled`] = !!calendar[`${d.key}_enabled`];
    state[`${d.key}_slots_input`] = slotsToInput(calendar[`${d.key}_schedule`]);
  });
  return state;
};

const EditWorkingTimeCalendar = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useCurrentUser();
  const canManage = isAdminRole(user?.role);

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !canManage) {
      navigate("/working-time-calendars/" + id);
    }
  }, [authLoading, canManage, navigate, id]);

  useEffect(() => {
    getWorkingTimeCalendar(id)
      .then((res) => {
        const c = res.data;
        setForm({
          name: c.name || "",
          time_zone: c.time_zone || "UTC",
          is_default: !!c.is_default,
          description: c.description || "",
          ...buildDayState(c),
        });
      })
      .catch(() => navigate("/working-time-calendars"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSave = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    const payload = {
      name: form.name,
      time_zone: form.time_zone,
      is_default: form.is_default,
      description: form.description,
    };
    DAYS.forEach((d) => {
      payload[`${d.key}_enabled`] = form[`${d.key}_enabled`];
      payload[`${d.key}_schedule`] = parseSlotsInput(form[`${d.key}_slots_input`]);
    });

    try {
      setSaving(true);
      await updateWorkingTimeCalendar(id, payload);
      navigate("/working-time-calendars/" + id);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update calendar");
    } finally {
      setSaving(false);
    }
  };

  if (loading || authLoading || !canManage || !form) {
    return (
      <div className="td-loading">
        <div className="td-spinner" />
        Loading...
      </div>
    );
  }

  return (
    <div className="ct-page">
      <div className="ct-scroll">
        <div className="ct-topbar">
          <div className="ct-breadcrumb">
            <span className="ct-bc-link" onClick={() => navigate("/working-time-calendars")}>Working Time Calendars</span>
            <span className="ct-bc-sep">›</span>
            <span className="ct-bc-link" onClick={() => navigate("/working-time-calendars/" + id)}>{form.name}</span>
            <span className="ct-bc-sep">›</span>
            <span className="ct-bc-current">edit</span>
          </div>
        </div>

        <div className="ct-actionbar">
          <button className="ct-save-btn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button className="ct-cancel-btn" onClick={() => navigate("/working-time-calendars/" + id)}>
            Cancel
          </button>
        </div>

        <div className="ct-form">
          <div className="ct-field">
            <label className="ct-label">Name <span className="ct-req">*</span></label>
            <input name="name" value={form.name} onChange={handleChange} className={"ct-input" + (errors.name ? " ct-input-err" : "")} />
            {errors.name && <span className="ct-err">{errors.name}</span>}
          </div>

          <div className="ct-row">
            <div className="ct-field">
              <label className="ct-label">Time Zone</label>
              <input name="time_zone" value={form.time_zone} onChange={handleChange} placeholder="e.g. UTC, Asia/Kolkata" className="ct-input" />
            </div>
            <div className="ct-field">
              <label className="ct-label">Is Default</label>
              <label className="wtc-checkbox-inline">
                <input type="checkbox" name="is_default" checked={form.is_default} onChange={handleChange} />
                Set as default calendar
              </label>
            </div>
          </div>

          <div className="ct-field">
            <label className="ct-label">Workday Schedule</label>
            <div className="wtc-form-schedule">
              {DAYS.map((d) => (
                <div key={d.key} className="wtc-form-day-row">
                  <label className="wtc-checkbox-inline wtc-form-day-check">
                    <input
                      type="checkbox"
                      name={`${d.key}_enabled`}
                      checked={form[`${d.key}_enabled`]}
                      onChange={handleChange}
                    />
                    {d.label}
                  </label>
                  <input
                    className="ct-input"
                    name={`${d.key}_slots_input`}
                    value={form[`${d.key}_slots_input`]}
                    onChange={handleChange}
                    placeholder="09:00-18:00, 14:00-20:00"
                    disabled={!form[`${d.key}_enabled`]}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="ct-field">
            <label className="ct-label">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} className="ct-textarea" rows={4} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditWorkingTimeCalendar;