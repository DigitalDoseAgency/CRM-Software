import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUser, updateUser } from "../../api/users";
import { getTeams, addTeamMember, removeTeamMember } from "../../api/teams";

const UserAccess = () => {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [user, setUser]       = useState(null);
  const [role, setRole]       = useState("employee");
  const [isActive, setIsActive] = useState(true);
  const [allTeams, setAllTeams] = useState([]);
  const [membership, setMembership] = useState({}); // { teamId: { checked, position } }

  useEffect(() => {
    Promise.all([getUser(id), getTeams()])
      .then(([userRes, teamsRes]) => {
        const u = userRes.data;
        setUser(u);
        setRole(u.role || "employee");
        setIsActive(u.is_active !== false);
        setAllTeams(teamsRes.data);

        const currentTeamIds = new Set((u.teams || []).map((t) => t.id));
        const initialMembership = {};
        teamsRes.data.forEach((t) => {
          const belongs = currentTeamIds.has(t.id);
          const existing = (u.teams || []).find((ut) => ut.id === t.id);
          initialMembership[t.id] = {
            checked: belongs,
            position: existing?.position || "",
          };
        });
        setMembership(initialMembership);
      })
      .catch(() => navigate("/users"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const toggleTeam = (teamId) => {
    setMembership((prev) => ({
      ...prev,
      [teamId]: { ...prev[teamId], checked: !prev[teamId].checked },
    }));
  };

  const setPosition = (teamId, value) => {
    setMembership((prev) => ({
      ...prev,
      [teamId]: { ...prev[teamId], position: value },
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      await updateUser(id, { role, is_active: isActive });

      const ops = Object.entries(membership).map(([teamId, m]) => {
        if (m.checked) {
          return addTeamMember(teamId, id, m.position || undefined);
        }
        return removeTeamMember(teamId, id).catch(() => null); // fine if wasn't a member
      });
      await Promise.all(ops);

      navigate("/users/" + id);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update access");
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
            <span className="cu-bc-link" onClick={() => navigate("/users/" + id)}>{user?.fullname}</span>
            <span className="cu-bc-sep">›</span>
            <span className="cu-bc-current">access</span>
          </div>
        </div>

        {/* Action bar */}
        <div className="cu-actionbar">
          <button className="cu-save-btn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button className="cu-cancel-btn" onClick={() => navigate("/users/" + id)}>Cancel</button>
        </div>

        <div className="cu-form">

          <div className="cu-section-title">Role & Status</div>

          <div className="cu-field-row">
            <div className="cu-field-group">
              <label className="cu-label">Type</label>
              <select
                className="cu-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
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
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="cu-checkbox"
                />
              </div>
            </div>
          </div>

          <div className="cu-section-title" style={{ marginTop: 8 }}>Team Membership</div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {allTeams.map((t) => {
              const m = membership[t.id] || { checked: false, position: "" };
              return (
                <div
                  key={t.id}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "10px 14px", border: "1.5px solid var(--border-md)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <input
                    type="checkbox"
                    className="cu-checkbox"
                    checked={m.checked}
                    onChange={() => toggleTeam(t.id)}
                  />
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-1)", minWidth: 140 }}>
                    {t.name}
                  </span>
                  <input
                    className="cu-input"
                    placeholder="Position (optional)"
                    value={m.position}
                    onChange={(e) => setPosition(t.id, e.target.value)}
                    disabled={!m.checked}
                    style={{ flex: 1 }}
                  />
                </div>
              );
            })}
            {allTeams.length === 0 && (
              <p style={{ fontSize: 13, color: "var(--text-3)" }}>No teams exist yet.</p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default UserAccess;
