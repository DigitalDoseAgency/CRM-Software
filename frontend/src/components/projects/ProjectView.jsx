import React from "react";
import { STATUS_CLASS, formatDate, getInitials } from "./projectUtils";

const ProjectView = ({ project, onBack, onEdit, canManage = true }) => {
  if (!project) return null;

  const members = Array.isArray(project.members) ? project.members : [];

  return (
    <div className="cv-page pj-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={onBack}>
          All Projects
        </button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{project.name}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{project.name}</h2>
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
                <span className="cv-value">{project.name || "--"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Status</span>
                <span className={`pj-badge ${STATUS_CLASS[project.status] || ""}`}>
                  {project.status || "--"}
                </span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Account</span>
                <span className="cv-value">{project.account || "--"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Board</span>
                <span className="cv-value">{project.board || "--"}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Team</span>
                <span className="cv-value">{project.team_name || "--"}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Start Date</span>
                <span className="cv-value">{formatDate(project.date_start)}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">End Date</span>
                <span className="cv-value">{formatDate(project.date_end)}</span>
              </div>

              <div className="cv-field cv-field-full">
                <span className="cv-label">Description</span>
                {project.description ? (
                  <span className="cv-value">{project.description}</span>
                ) : (
                  <span className="cv-value cv-muted">None</span>
                )}
              </div>
            </div>
          </div>

          {/* Members */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-blue" />
              <h3>Members</h3>
              {members.length > 0 && <span className="cv-section-count">{members.length}</span>}
            </div>

            {members.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="pj-members-grid">
                {members.map((m, i) => (
                  <div key={i} className="pj-member-chip">
                    <span className="pj-member-avatar">{getInitials(m)}</span>
                    <span className="pj-member-name">{m}</span>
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
              <span className="cv-value">{project.created_by || "--"}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Created At</span>
              <span className="cv-value">{formatDate(project.created_at)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectView;