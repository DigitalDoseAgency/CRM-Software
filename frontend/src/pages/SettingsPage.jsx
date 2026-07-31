import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ChevronRight, Check } from "lucide-react";

const API = "http://127.0.0.1:5000/api";

const authHeaders = () => ({
  headers: { Authorization: "Bearer " + localStorage.getItem("token") },
});

const TABS = ["General", "Locale", "System"];

const TIMEZONES = ["UTC", "Asia/Kolkata", "America/New_York", "America/Los_Angeles", "Europe/London", "Asia/Dubai", "Asia/Singapore"];
const DATE_FORMATS = ["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"];
const TIME_FORMATS = ["HH:mm", "hh:mm A"];
const WEEK_DAYS = ["Sunday", "Monday"];

const Spinner = ({ size = 28 }) => (
  <div
    style={{
      width: size, height: size, borderRadius: "50%",
      border: "3px solid var(--divider)", borderTopColor: "#c0392b",
      animation: "spin 0.7s linear infinite",
    }}
  />
);

const SettingsPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("General");

  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [systemReqs, setSystemReqs] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    axios.get(`${API}/admin/app-settings`, authHeaders())
      .then((res) => { setSaved(res.data); setDraft(res.data); })
      .catch(() => setLoadError(true));
    axios.get(`${API}/admin/system-requirements`, authHeaders())
      .then((res) => setSystemReqs(res.data))
      .catch(() => {});
  }, []);

  const isDirty = saved && draft && JSON.stringify(saved) !== JSON.stringify(draft);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await axios.put(`${API}/admin/app-settings`, draft, authHeaders());
      setSaved(res.data);
      setDraft(res.data);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
    } catch (err) {
      // keep draft intact so nothing typed is lost
    }
    setSaving(false);
  };

  const handleCancel = () => {
    setDraft(saved);
  };

  const set = (key, value) => setDraft({ ...draft, [key]: value });

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", padding: "4px 4px 32px" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, marginBottom: 14 }}>
        <span onClick={() => navigate("/administration")} style={{ color: "#c0392b", fontWeight: 700, cursor: "pointer" }}>
          Administration
        </span>
        <ChevronRight size={14} style={{ color: "var(--text-secondary)" }} />
        <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>Settings</span>
      </div>

      {/* Header with Save/Cancel */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <h2 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
          Settings
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {savedFlash && (
            <span style={{ fontSize: 12.5, color: "#10b981", display: "flex", alignItems: "center", fontWeight: 600 }}>
              <Check size={14} style={{ marginRight: 4 }} /> Saved
            </span>
          )}
          <button onClick={handleSave} disabled={!isDirty || saving} style={{ ...saveBtn, opacity: isDirty ? 1 : 0.5, cursor: isDirty ? "pointer" : "default" }}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button onClick={handleCancel} disabled={!isDirty} style={{ ...cancelBtn, opacity: isDirty ? 1 : 0.5, cursor: isDirty ? "pointer" : "default" }}>
            Cancel
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 28, borderBottom: "1.5px solid var(--card-border)", marginBottom: 20 }}>
        {TABS.map((tab) => (
          <div
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              paddingBottom: 10, cursor: "pointer", fontSize: 13.5, fontWeight: 700,
              color: activeTab === tab ? "#c0392b" : "var(--text-secondary)",
              borderBottom: activeTab === tab ? "2.5px solid #c0392b" : "2.5px solid transparent",
            }}
          >
            {tab}
          </div>
        ))}
      </div>

      {/* Tab content */}
      <div style={cardStyle}>
        {!draft && !loadError && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "50px 0", gap: 12 }}>
            <Spinner />
            <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Loading settings...</span>
          </div>
        )}

        {loadError && !draft && (
          <p style={{ fontSize: 13, color: "#c0392b" }}>Couldn't load settings. Check that the backend is running and try refreshing.</p>
        )}

        {draft && activeTab === "General" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <p style={sectionSubLabel}>Company Profile</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <FieldRow label="Company Name" hint="Shown across the app wherever your organization name appears.">
                <input style={inputStyle} value={draft.company_name || ""} onChange={(e) => set("company_name", e.target.value)} />
              </FieldRow>
              <FieldRow label="Platform Tagline" hint="The small text shown under your logo in the sidebar.">
                <input style={inputStyle} value={draft.tagline || ""} onChange={(e) => set("tagline", e.target.value)} />
              </FieldRow>
              <FieldRow label="Support Email" hint="Contact address for your team.">
                <input style={inputStyle} type="email" value={draft.support_email || ""} onChange={(e) => set("support_email", e.target.value)} placeholder="support@yourcompany.com" />
              </FieldRow>
              <FieldRow label="Website" hint="Your company's public website.">
                <input style={inputStyle} value={draft.website || ""} onChange={(e) => set("website", e.target.value)} placeholder="https://yourcompany.com" />
              </FieldRow>
            </div>
          </div>
        )}

        {draft && activeTab === "Locale" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <FieldRow label="Time Zone">
                <select style={inputStyle} value={draft.default_timezone || "UTC"} onChange={(e) => set("default_timezone", e.target.value)}>
                  {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
                </select>
              </FieldRow>
              <FieldRow label="First Day of Week">
                <select style={inputStyle} value={draft.first_day_of_week || "Sunday"} onChange={(e) => set("first_day_of_week", e.target.value)}>
                  {WEEK_DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </FieldRow>
              <FieldRow label="Date Format">
                <select style={inputStyle} value={draft.date_format || "MM/DD/YYYY"} onChange={(e) => set("date_format", e.target.value)}>
                  {DATE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </FieldRow>
              <FieldRow label="Time Format">
                <select style={inputStyle} value={draft.time_format || "HH:mm"} onChange={(e) => set("time_format", e.target.value)}>
                  {TIME_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </FieldRow>
            </div>
          </div>
        )}

        {draft && activeTab === "System" && (
          <div>
            <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>
              Read-only — reflects the environment actually running this app, not editable configuration.
            </p>
            {systemReqs ? (
              <div>
                <SysRow label="API Base URL" value={API} />
                <SysRow label="Python" value={systemReqs.python_version} />
                <SysRow label="Flask" value={systemReqs.flask_version} />
                <SysRow label="SQLAlchemy" value={systemReqs.sqlalchemy_version} />
                <SysRow label="Database" value={systemReqs.database} last />
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "20px 0" }}>
                <Spinner size={18} />
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Loading environment info...</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const FieldRow = ({ label, hint, children }) => (
  <div>
    <label style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-tertiary)", display: "block", marginBottom: 5 }}>{label}</label>
    {children}
    {hint && <p style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 5 }}>{hint}</p>}
  </div>
);

const SysRow = ({ label, value, last }) => (
  <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: last ? "none" : "1px solid var(--divider)", fontSize: 13 }}>
    <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{label}</span>
    <span style={{ color: "var(--text-secondary)" }}>{value}</span>
  </div>
);

const sectionSubLabel = {
  fontSize: 11, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", color: "#c0392b", margin: 0,
};

const cardStyle = {
  background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: 14,
  padding: "24px", boxShadow: "0 2px 8px var(--shadow)", minHeight: 160,
};

const inputStyle = {
  width: "100%", padding: "9px 11px", borderRadius: 8, border: "1px solid var(--input-border)",
  fontSize: 13, fontFamily: "'Inter', sans-serif", color: "var(--text-primary)", outline: "none",
  background: "var(--input-bg)",
};

const saveBtn = {
  fontSize: 13, fontWeight: 700, color: "#fff", background: "#c0392b",
  border: "none", borderRadius: 8, padding: "9px 20px",
};

const cancelBtn = {
  fontSize: 13, fontWeight: 700, color: "var(--text-tertiary)", background: "var(--hover-bg)",
  border: "1px solid var(--card-border)", borderRadius: 8, padding: "9px 20px",
};

export default SettingsPage;