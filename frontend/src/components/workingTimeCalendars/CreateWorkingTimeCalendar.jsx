import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createWorkingTimeCalendar } from "../../api/workingTimeCalendars";
import { useCurrentUser, isAdminRole } from "../../hooks/useCurrentUser";
import { DAYS, parseSlotsInput } from "./wtcUtils";

const buildDayState = () => {
  const state = {};
  DAYS.forEach((d, i) => {
    state[`${d.key}_enabled`] = i < 5; // Mon-Fri on by default, like the reference
    state[`${d.key}_slots_input`] = i < 5 ? "09:00-18:00" : "";
  });
  return state;
};

const CreateWorkingTimeCalendar = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useCurrentUser();
  const canManage = isAdminRole(user?.role);

  const [form, setForm] = useState({
    name: "",
    time_zone: "UTC",
    is_default: false,
    description: "",
    ...buildDayState(),
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !canManage) {
      navigate("/working-time-calendars");
    }
  }, [authLoading, canManage, navigate]);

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
      const res = await createWorkingTimeCalendar(payload);
      navigate("/working-time-calendars/" + res.data.id);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to create calendar");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !canManage) {
    return null;
  }

  return (
    <div className="ct-page">
      <div className="ct-scroll">
        <div className="ct-topbar">
          <div className="ct-breadcrumb">
            <span className="ct-bc-link" onClick={() => navigate("/working-time-calendars")}>Working Time Calendars</span>
            <span className="ct-bc-sep">›</span>
            <span className="ct-bc-current">create</span>
          </div>
        </div>

        <div className="ct-actionbar">
          <button className="ct-save-btn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button className="ct-cancel-btn" onClick={() => navigate("/working-time-calendars")}>Cancel</button>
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

export default CreateWorkingTimeCalendar;