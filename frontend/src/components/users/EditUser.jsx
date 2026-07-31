import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUser, updateUser } from "../../api/users";

const EMPTY_FORM = {
  username: "", fullname: "", title: "", email: "",
  phone: "", role: "employee", gender: "", is_active: true,
  password: "", confirm_password: "",
};

const EditUser = () => {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [form, setForm]       = useState(EMPTY_FORM);
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    getUser(id)
      .then((res) => {
        const u = res.data;
        setForm({
          username: u.username || "",
          fullname: u.fullname || "",
          title: u.title || "",
          email: u.email || "",
          phone: u.phone || "",
          role: u.role || "employee",
          gender: u.gender || "",
          is_active: u.is_active !== false,
          password: "",
          confirm_password: "",
        });
      })
      .catch(() => navigate("/users"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSave = async () => {
    const errs = {};
    if (!form.username.trim()) errs.username = "Username is required";
    if (!form.fullname.trim()) errs.fullname = "Full name is required";
    if (form.password && form.password !== form.confirm_password) {
      errs.confirm_password = "Passwords do not match";
    }
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    try {
      setSaving(true);
      const payload = {
        username: form.username,
        fullname: form.fullname,
        title: form.title,
        email: form.email,
        phone: form.phone,
        role: form.role,
        gender: form.gender,
        is_active: form.is_active,
      };
      if (form.password) payload.password = form.password;

      await updateUser(id, payload);
      navigate("/users/" + id);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update user");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="ud-loading">
        <div className="ud-spinner" />
        Loading...
      </div>
    );
  }

  return (
    <div className="cu-page">
      <div className="cu-scroll">

        {/* Breadcrumb */}
        <div className="cu-topbar">
          <div className="cu-breadcrumb">
            <span className="cu-bc-link" onClick={() => navigate("/users")}>Users</span>
            <span className="cu-bc-sep">›</span>
            <span className="cu-bc-link" onClick={() => navigate("/users/" + id)}>{form.fullname}</span>
            <span className="cu-bc-sep">›</span>
            <span className="cu-bc-current">edit</span>
          </div>
        </div>

        {/* Action bar */}
        <div className="cu-actionbar">
          <button className="cu-save-btn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button className="cu-cancel-btn" onClick={() => navigate("/users/" + id)}>Cancel</button>
        </div>

        <div className="cu-body">

          {/* ── LEFT FORM ── */}
          <div className="cu-form">

            {/* Username */}
            <div className="cu-field-group">
              <label className="cu-label">
                User Name <span className="cu-req">*</span>
              </label>
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                className={"cu-input" + (errors.username ? " cu-input-err" : "")}
              />
              {errors.username && <span className="cu-err">{errors.username}</span>}
            </div>

            {/* Name row */}
            <div className="cu-field-row">
              <div className="cu-field-group">
                <label className="cu-label">
                  Name <span className="cu-req">*</span>
                </label>
                <input
                  name="fullname"
                  value={form.fullname}
                  onChange={handleChange}
                  placeholder="Full Name"
                  className={"cu-input" + (errors.fullname ? " cu-input-err" : "")}
                />
                {errors.fullname && <span className="cu-err">{errors.fullname}</span>}
              </div>
              <div className="cu-field-group">
                <label className="cu-label">Title</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className="cu-input"
                />
              </div>
            </div>

            {/* Email */}
            <div className="cu-field-group">
              <label className="cu-label">Email</label>
              <input
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="email@example.com"
                className="cu-input"
              />
            </div>

            {/* Phone */}
            <div className="cu-field-group">
              <label className="cu-label">Phone</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
                className="cu-input"
              />
            </div>

            {/* Gender */}
            <div className="cu-field-group">
              <label className="cu-label">Gender</label>
              <select name="gender" value={form.gender} onChange={handleChange} className="cu-select">
                <option value="">Not Set</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Teams section */}
            <div className="cu-section-title">Teams and Access Control</div>

            <div className="cu-field-row">
              <div className="cu-field-group">
                <label className="cu-label">Type</label>
                <select name="role" value={form.role} onChange={handleChange} className="cu-select">
                  <option value="admin">Administrator</option>
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="hr">HR</option>
                  <option value="client">Client</option>
                </select>
              </div>
              <div className="cu-field-group">
                <label className="cu-label">Is Active</label>
                <div className="cu-checkbox-wrap">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={form.is_active}
                    onChange={handleChange}
                    className="cu-checkbox"
                  />
                </div>
              </div>
            </div>

            {/* Password section */}
            <div className="cu-section-title">Password</div>
            <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: -8 }}>
              Leave blank to keep the current password.
            </p>

            <div className="cu-field-group">
              <label className="cu-label">New Password</label>
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                className="cu-input"
              />
            </div>

            <div className="cu-field-group">
              <label className="cu-label">Confirm New Password</label>
              <input
                name="confirm_password"
                type="password"
                value={form.confirm_password}
                onChange={handleChange}
                className={"cu-input" + (errors.confirm_password ? " cu-input-err" : "")}
              />
              {errors.confirm_password && <span className="cu-err">{errors.confirm_password}</span>}
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default EditUser;
