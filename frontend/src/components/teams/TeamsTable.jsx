import { useNavigate } from "react-router-dom";

const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const AVATAR_COLORS = [
  "#ef4444","#f97316","#eab308","#22c55e",
  "#14b8a6","#3b82f6","#8b5cf6","#ec4899",
];

const getAvatarColor = (name) => {
  const idx = (name?.charCodeAt(0) || 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
};

const TeamsTable = ({ teams, loading }) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="teams-loading">
        <div className="teams-spinner" />
        Loading teams...
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="teams-empty">
        <svg width="40" height="40" fill="none" viewBox="0 0 24 24"
          stroke="currentColor" strokeWidth={1.2}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
        </svg>
        <p>No teams found</p>
      </div>
    );
  }

  return (
    <div className="teams-grid">
      {teams.map((t) => {
        const members = t.users || [];
        const previewMembers = members.slice(0, 3);
        const extraCount = members.length - previewMembers.length;

        return (
          <div
            key={t.id}
            className="team-card"
            onClick={() => navigate("/teams/" + t.id)}
          >
            <div className="team-card-top">
              <div className="team-card-icon">{getInitials(t.name)}</div>
              <span className="team-status-badge">{t.status || "active"}</span>
            </div>

            <div className="team-card-body">
              <h3 className="team-card-name">{t.name}</h3>
              <p className="team-card-desc">
                {t.description || "No description added yet."}
              </p>
            </div>

            <div className="team-card-footer">
              <div className="team-avatar-stack">
                {previewMembers.length > 0 ? (
                  previewMembers.map((m) => (
                    <div
                      key={m.id}
                      className="team-avatar-mini"
                      style={{ background: getAvatarColor(m.fullname) }}
                      title={m.fullname}
                    >
                      {getInitials(m.fullname)}
                    </div>
                  ))
                ) : (
                  <span className="team-no-members">No members</span>
                )}
                {extraCount > 0 && (
                  <div className="team-avatar-mini team-avatar-more">+{extraCount}</div>
                )}
              </div>
              <span className="team-member-count">
                {members.length} {members.length === 1 ? "member" : "members"}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TeamsTable;
