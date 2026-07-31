import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getTeam, updateTeam } from "../../api/teams";

const EMPTY_FORM = {
  name: "", roles: "", position_list: "",
  layout_set: "", working_time_calendar: "", description: "",
};

const EditTeam = () => {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [form, setForm]       = useState(EMPTY_FORM);
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    getTeam(id)
      .then((res) => {
        const t = res.data;
        setForm({
          name: t.name || "",
          roles: t.roles || "",
          position_list: t.position_list || "",
          layout_set: t.layout_set || "",
          working_time_calendar: t.working_time_calendar || "",
          description: t.description || "",
        });
      })
      .catch(() => navigate("/teams"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSave = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    try {
      setSaving(true);
      await updateTeam(id, form);
      navigate("/teams/" + id);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update team");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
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

        {/* Breadcrumb */}
        <div className="ct-topbar">
          <div className="ct-breadcrumb">
            <span className="ct-bc-link" onClick={() => navigate("/teams")}>Teams</span>
            <span className="ct-bc-sep">›</span>
            <span className="ct-bc-link" onClick={() => navigate("/teams/" + id)}>{form.name}</span>
            <span className="ct-bc-sep">›</span>
            <span className="ct-bc-current">edit</span>
          </div>
        </div>

        {/* Action bar */}
        <div className="ct-actionbar">
          <button className="ct-save-btn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button className="ct-cancel-btn" onClick={() => navigate("/teams/" + id)}>
            Cancel
          </button>
        </div>

        {/* Form */}
        <div className="ct-form">

          {/* Name */}
          <div className="ct-field">
            <label className="ct-label">
              Name <span className="ct-req">*</span>
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className={"ct-input" + (errors.name ? " ct-input-err" : "")}
            />
            {errors.name && <span className="ct-err">{errors.name}</span>}
          </div>

          {/* Roles + Position List */}
          <div className="ct-row">
            <div className="ct-field">
              <label className="ct-label">Roles</label>
              <input
                name="roles"
                value={form.roles}
                onChange={handleChange}
                placeholder="e.g. Manager, Administrator"
                className="ct-input"
              />
            </div>
            <div className="ct-field">
              <label className="ct-label">Position List</label>
              <input
                name="position_list"
                value={form.position_list}
                onChange={handleChange}
                placeholder="e.g. HR, Manager, Employee"
                className="ct-input"
              />
            </div>
          </div>

          {/* Layout Set + Working Time Calendar */}
          <div className="ct-row">
            <div className="ct-field">
              <label className="ct-label">Layout Set</label>
              <input
                name="layout_set"
                value={form.layout_set}
                onChange={handleChange}
                placeholder="e.g. Default"
                className="ct-input"
              />
            </div>
            <div className="ct-field">
              <label className="ct-label">Working Time Calendar</label>
              <input
                name="working_time_calendar"
                value={form.working_time_calendar}
                onChange={handleChange}
                placeholder="e.g. IST 10:00 AM - 7:00 PM"
                className="ct-input"
              />
            </div>
          </div>

          {/* Description */}
          <div className="ct-field">
            <label className="ct-label">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="ct-textarea"
              rows={4}
            />
          </div>

        </div>
      </div>
    </div>
  );
};

export default EditTeam;
