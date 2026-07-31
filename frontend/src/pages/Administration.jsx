import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import React from "react";
import {
  Users, UserCog, ShieldCheck, Activity, Server,
  Paperclip, ChevronRight, RefreshCw, Settings as SettingsIcon,
  Monitor, KeyRound, Puzzle, Cpu, Check
} from "lucide-react";

const API = "http://127.0.0.1:5000/api";

const authHeaders = () => ({
  headers: { Authorization: "Bearer " + localStorage.getItem("token") },
});

// Real feature inventory — kept in sync with the routes actually
// registered in App.js. This is what "Extensions" maps to: an honest
// list of what your CRM has, not a plugin marketplace.
const INSTALLED_MODULES = [
  "CRM Core (Accounts, Contacts, Leads, Opportunities)",
  "Activities (Emails, Calendar, Meetings, Calls, Tasks)",
  "Cases",
  "Campaigns",
  "Sales & Purchases",
  "Documents",
  "Knowledge Base",
  "Reports",
  "Projects & Project Tasks",
  "Working Time Calendars",
  "HR Suite (Employees, Leaves, Attendance, Payroll, Performance)",
  "Recruitment (Jobs & Candidates)",
  "Stream & Global Stream (Activity Logging)",
  "Administration",
];

const Spinner = ({ size = 18 }) => (
  <div
    style={{
      width: size, height: size, borderRadius: "50%",
      border: "2.5px solid var(--divider)", borderTopColor: "#c0392b",
      animation: "spin 0.7s linear infinite",
    }}
  />
);

const Administration = () => {
  const navigate = useNavigate();

  const [rolesSummary, setRolesSummary] = useState({ total_users: null, roles: [] });
  const [teamsCount, setTeamsCount] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [systemInfo, setSystemInfo] = useState(null);
  const [systemReqs, setSystemReqs] = useState(null);
  const [documentsCount, setDocumentsCount] = useState(null);
  const [companyName, setCompanyName] = useState(null);
  const [applicationName, setApplicationName] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    const [roles, teams, stream, sys, docs, reqs, settings] = await Promise.allSettled([
      axios.get(`${API}/admin/roles-summary`, authHeaders()),
      axios.get(`${API}/teams`, authHeaders()),
      axios.get(`${API}/global-stream?limit=6`, authHeaders()),
      axios.get(`${API}/admin/system-info`, authHeaders()),
      axios.get(`${API}/documents`, authHeaders()),
      axios.get(`${API}/admin/system-requirements`, authHeaders()),
      axios.get(`${API}/admin/app-settings`, authHeaders()),
    ]);

    if (roles.status === "fulfilled") setRolesSummary(roles.value.data);
    if (teams.status === "fulfilled") setTeamsCount(teams.value.data.length);
    if (stream.status === "fulfilled") setRecentActivity(stream.value.data);
    if (sys.status === "fulfilled") setSystemInfo(sys.value.data);
    if (docs.status === "fulfilled") setDocumentsCount(docs.value.data.length);
    if (reqs.status === "fulfilled") setSystemReqs(reqs.value.data);
    if (settings.status === "fulfilled") {
      setCompanyName(settings.value.data.company_name);
      setApplicationName(settings.value.data.application_name);
    }

    setLoading(false);
  };

  useEffect(() => { loadAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const describeActivity = (e) => {
    const who = e.actor_name || "Someone";
    if (e.action === "created") return `${who} created ${e.entity_type.toLowerCase()} "${e.entity_name}"`;
    if (e.action === "deleted") return `${who} deleted ${e.entity_type.toLowerCase()} "${e.entity_name}"`;
    if (e.action === "updated" && e.field) return `${who} changed ${e.field} on ${e.entity_type.toLowerCase()} "${e.entity_name}"`;
    return `${who} updated ${e.entity_type.toLowerCase()} "${e.entity_name}"`;
  };

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", padding: "4px 4px 32px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
            Administration
          </h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "4px 0 0" }}>
            System, user, and data management for DigitalDose CRM
          </p>
        </div>
        <button onClick={loadAll} style={refreshBtn}>
          <RefreshCw size={14} style={{ marginRight: 6 }} className={loading ? "spin" : ""} />
          Refresh
        </button>
      </div>

      <style>{`.spin { animation: spin 0.8s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {loading && !systemInfo && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "60px 0", gap: 12 }}>
          <Spinner size={26} />
          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>Loading administration data...</span>
        </div>
      )}

      {(!loading || systemInfo) && (
      <>
      {/* SYSTEM SECTION */}
      <Section title="System">
        {/* Settings — dedicated page, this is just the entry card */}
        <Card
          icon={SettingsIcon} color="#ef4444" bg="#fef2f2"
          title="Settings"
          description="System settings of application."
          stat={companyName || null}
          onClick={() => navigate("/administration/settings")}
        />

        {/* User Interface — now a dedicated page (General / Navbar / Dashboard), no theme toggle */}
        <Card
          icon={Monitor} color="#8b5cf6" bg="#f5f3ff"
          title="User Interface"
          description="Configure navbar layout and dashboard."
          stat={applicationName || null}
          onClick={() => navigate("/administration/user-interface")}
        />

        {/* Authentication — read-only real description */}
        <Card icon={KeyRound} color="#3b82f6" bg="#eff6ff" title="Authentication" description="How authentication is configured.">
          <div style={{ marginTop: 10 }}>
            <div style={roleRow}><span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Method</span><span style={{ color: "var(--text-secondary)" }}>JWT Bearer Token</span></div>
            <div style={roleRow}><span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Library</span><span style={{ color: "var(--text-secondary)" }}>flask-jwt-extended</span></div>
            <div style={{ ...roleRow, borderBottom: "none" }}><span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Password Hashing</span><span style={{ color: "var(--text-secondary)" }}>bcrypt</span></div>
          </div>
        </Card>

        {/* Extensions — real, read-only module inventory */}
        <Card icon={Puzzle} color="#f59e0b" bg="#fffbeb" title="Extensions" description="Modules currently built into your CRM.">
          <div style={{ marginTop: 10 }}>
            {INSTALLED_MODULES.map((m) => (
              <div key={m} style={{ ...roleRow, justifyContent: "flex-start", gap: 8 }}>
                <Check size={13} style={{ color: "#10b981", flexShrink: 0 }} />
                <span style={{ color: "var(--text-primary)" }}>{m}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* System Requirements — real environment info */}
        <Card icon={Cpu} color="#06b6d4" bg="#ecfeff" title="System Requirements" description="Environment currently running the backend.">
          {systemReqs ? (
            <div style={{ marginTop: 10 }}>
              <div style={roleRow}><span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Python</span><span style={{ color: "var(--text-secondary)" }}>{systemReqs.python_version}</span></div>
              <div style={roleRow}><span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Flask</span><span style={{ color: "var(--text-secondary)" }}>{systemReqs.flask_version}</span></div>
              <div style={roleRow}><span style={{ color: "var(--text-primary)", fontWeight: 600 }}>SQLAlchemy</span><span style={{ color: "var(--text-secondary)" }}>{systemReqs.sqlalchemy_version}</span></div>
              <div style={{ ...roleRow, borderBottom: "none" }}><span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Database</span><span style={{ color: "var(--text-secondary)" }}>{systemReqs.database}</span></div>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0" }}>
              <Spinner />
              <span style={emptyText}>Loading...</span>
            </div>
          )}
        </Card>
      </Section>

      {/* USERS SECTION */}
      <Section title="Users">
        <Card
          icon={Users} color="#3b82f6" bg="#eff6ff"
          title="Users"
          description="Manage user accounts, access, and status."
          stat={rolesSummary.total_users !== null ? `${rolesSummary.total_users} total` : null}
          onClick={() => navigate("/users")}
        />
        <Card
          icon={UserCog} color="#8b5cf6" bg="#f5f3ff"
          title="Teams"
          description="Manage teams, membership, and positions."
          stat={teamsCount !== null ? `${teamsCount} total` : null}
          onClick={() => navigate("/teams")}
        />
        <Card
          icon={ShieldCheck} color="#f59e0b" bg="#fffbeb"
          title="Roles"
          description="Roles currently assigned across your users."
        >
          {rolesSummary.roles.length > 0 ? (
            <div style={{ marginTop: 10 }}>
              {rolesSummary.roles.map((r) => (
                <div key={r.role} style={roleRow}>
                  <span style={{ textTransform: "capitalize", color: "var(--text-primary)", fontWeight: 600 }}>{r.role}</span>
                  <span style={{ color: "var(--text-secondary)" }}>{r.count} user{r.count !== 1 ? "s" : ""}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={emptyText}>No role data available.</p>
          )}
        </Card>
        <Card
          icon={Activity} color="#14b8a6" bg="#f0fdfa"
          title="Action History"
          description="Recent create, update, and delete activity across the CRM."
          onClick={() => navigate("/global-stream")}
        >
          {recentActivity.length > 0 ? (
            <div style={{ marginTop: 10 }}>
              {recentActivity.map((e) => (
                <div key={e.id} style={activityRow}>
                  <span style={{ color: "var(--text-primary)" }}>{describeActivity(e)}</span>
                  <span style={{ color: "var(--text-secondary)", fontSize: 11, whiteSpace: "nowrap", marginLeft: 12 }}>
                    {e.created_at ? new Date(e.created_at).toLocaleString() : ""}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={emptyText}>No recent activity.</p>
          )}
        </Card>
      </Section>

      {/* DATA SECTION */}
      <Section title="Data">
        <Card
          icon={Paperclip} color="#06b6d4" bg="#ecfeff"
          title="Attachments"
          description="Files and documents stored in Supabase storage."
          stat={documentsCount !== null ? `${documentsCount} total` : null}
          onClick={() => navigate("/documents")}
        />
      </Section>

      {/* SERVER STATUS */}
      <Section title="Status">
        <Card icon={Server} color="#ef4444" bg="#fef2f2" title="Server & Database" description="Live connectivity status.">
          {systemInfo ? (
            <div style={{ marginTop: 10 }}>
              <div style={roleRow}>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Server</span>
                <StatusPill ok={systemInfo.server_status === "online"} label={systemInfo.server_status} />
              </div>
              <div style={{ ...roleRow, borderBottom: "none" }}>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Database</span>
                <StatusPill ok={systemInfo.database_status === "connected"} label={systemInfo.database_status} />
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0" }}>
              <Spinner />
              <span style={emptyText}>Checking status...</span>
            </div>
          )}
        </Card>
      </Section>
      </>
      )}
    </div>
  );
};

const Section = ({ title, children }) => (
  <div style={{ marginBottom: 28 }}>
    <p style={sectionLabel}>{title}</p>
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>
  </div>
);

const Card = ({ icon: Icon, color, bg, title, description, stat, onClick, children }) => (
  <div style={cardStyle}>
    <div
      style={{ display: "flex", alignItems: "center", gap: 14, cursor: onClick ? "pointer" : "default" }}
      onClick={onClick}
    >
      <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={20} style={{ color }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--text-primary)" }}>{title}</div>
        <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>{description}</div>
      </div>
      {stat && <div style={statBadge}>{stat}</div>}
      {onClick && !stat && <ChevronRight size={18} style={{ color: "var(--text-secondary)" }} />}
    </div>
    {children}
  </div>
);

const StatusPill = ({ ok, label }) => (
  <span style={{
    fontSize: 11, fontWeight: 700, textTransform: "capitalize",
    padding: "3px 10px", borderRadius: 999,
    background: ok ? "#ecfdf5" : "#fef2f2",
    color: ok ? "#10b981" : "#ef4444",
  }}>
    {label}
  </span>
);

const sectionLabel = {
  fontSize: 11, fontWeight: 800, letterSpacing: 1.2, textTransform: "uppercase",
  color: "var(--text-secondary)", marginBottom: 10,
};

const cardStyle = {
  background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: 14,
  padding: "16px 18px", boxShadow: "0 2px 8px var(--shadow)",
};

const roleRow = {
  display: "flex", alignItems: "center", justifyContent: "space-between",
  padding: "8px 0", borderBottom: "1px solid var(--divider)", fontSize: 13,
};

const activityRow = {
  display: "flex", alignItems: "flex-start", justifyContent: "space-between",
  padding: "7px 0", borderBottom: "1px solid var(--divider)", fontSize: 12.5,
};

const emptyText = { fontSize: 12.5, color: "var(--text-secondary)", marginTop: 10 };

const statBadge = {
  fontSize: 11.5, fontWeight: 700, color: "#c0392b", background: "#fef2f2",
  padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap",
};

const refreshBtn = {
  display: "flex", alignItems: "center", fontSize: 12.5, fontWeight: 600,
  color: "var(--text-tertiary)", background: "var(--hover-bg)", border: "1px solid var(--card-border)",
  borderRadius: 10, padding: "8px 14px", cursor: "pointer",
};

export default Administration;