import React from "react";
import { useNavigate } from "react-router-dom";
import { TYPE_CLASS, formatDate, formatBudget } from "./campaignUtils";

const getInitials = (name) => {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const CampaignView = ({ campaign, onBack, onEdit, canManage }) => {
  const navigate = useNavigate();

  if (!campaign) return null;

  const assignedUserName = campaign.assigned_user_name;
  const teamName = campaign.team_name;
  const leads = campaign.leads || [];
  const opportunities = campaign.opportunities || [];

  return (
    <div className="cv-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={onBack}>
          All Campaigns
        </button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{campaign.name}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{campaign.name}</h2>
        {canManage && (
          <button className="btn-primary" onClick={onEdit}>
            Edit
          </button>
        )}
      </div>

      <div className="cv-layout">
        <div className="cv-main-col">
          <div className="cv-card">
            <div className="cv-grid">
              <div className="cv-field">
                <span className="cv-label">Name</span>
                <span className="cv-value">{campaign.name || "--"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Status</span>
                <span className="cv-value">{campaign.status || "--"}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Type</span>
                <span className={`type-pill ${TYPE_CLASS[campaign.type] || ""}`}>
                  <i className="type-dot" />
                  {campaign.type || "--"}
                </span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Start Date</span>
                <span className="cv-value">{formatDate(campaign.start_date)}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Budget</span>
                <span className="cv-value">{formatBudget(campaign.budget)}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">End Date</span>
                <span className="cv-value">{formatDate(campaign.end_date)}</span>
              </div>

              <div className="cv-field cv-field-full">
                <span className="cv-label">Description</span>
                {campaign.description ? (
                  <div
                    className="cv-description"
                    dangerouslySetInnerHTML={{ __html: campaign.description }}
                  />
                ) : (
                  <span className="cv-value cv-muted">None</span>
                )}
              </div>
            </div>
          </div>

          {/* Log */}
          <div className="cv-section">
            <div className="cv-section-head">
              <h3>Log</h3>
            </div>
            <div className="cv-section-empty">No Data</div>
          </div>

          {/* Opportunities */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-green" />
              <h3>Opportunities</h3>
              {opportunities.length > 0 && (
                <span className="cv-section-count">{opportunities.length}</span>
              )}
            </div>

            {opportunities.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="cv-related-list">
                {opportunities.map((o) => (
                  <div
                    key={o.id}
                    className="cv-related-row"
                    onClick={() => navigate(`/opportunities/${o.id}`)}
                  >
                    <span className="cv-related-name">{o.name}</span>
                    <span className="cv-related-sub">{o.account_name || "--"}</span>
                    <span className="cv-related-sub">{o.stage || "--"}</span>
                    <span className="cv-related-sub">{formatBudget(o.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Leads */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-pink" />
              <h3>Leads</h3>
              {leads.length > 0 && (
                <span className="cv-section-count">{leads.length}</span>
              )}
            </div>

            {leads.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="cv-related-list">
                {leads.map((l) => (
                  <div
                    key={l.id}
                    className="cv-related-row"
                    onClick={() => navigate(`/leads/${l.id}`)}
                  >
                    <span className="cv-related-name">{l.full_name || l.name || "--"}</span>
                    <span className="cv-related-sub">{l.account_name || "--"}</span>
                    <span className="cv-related-sub">{l.status || "--"}</span>
                    <span className="cv-related-sub">{l.email || "--"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="cv-side-col">
          <div className="cv-sidebar">
            <div className="cv-field">
              <span className="cv-label">Assigned User</span>
              {assignedUserName ? (
                <div className="cv-user">
                  <span className="cv-user-avatar">{getInitials(assignedUserName)}</span>
                  <span className="cv-value">{assignedUserName}</span>
                </div>
              ) : (
                <span className="cv-value cv-muted">Unassigned</span>
              )}
            </div>

            <div className="cv-field">
              <span className="cv-label">Team</span>
              <span className={`cv-value ${teamName ? "" : "cv-muted"}`}>
                {teamName || "None"}
              </span>
            </div>
          </div>

          <div className="cv-sidebar">
            <div className="cv-section-head">
              <h3>Statistics</h3>
            </div>

            <div className="cv-field">
              <span className="cv-label">Sent</span>
              <span className="cv-value cv-muted">--</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Leads Created</span>
              <span className="cv-value">{leads.length || "--"}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Opted In</span>
              <span className="cv-value cv-muted">--</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Revenue</span>
              <span className="cv-value cv-muted">--</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampaignView;