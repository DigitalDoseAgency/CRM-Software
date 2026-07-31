import React from "react";
import { STAGE_CLASS, PRIORITY_CLASS, formatDate, getInitials } from "./projectTaskUtils";
import { updateProjectTask } from "../../api/projectTasks";

const ProjectTaskView = ({ task, onBack, onEdit, refresh, canManage = true }) => {
  if (!task) return null;

  const collaborators = Array.isArray(task.collaborators) ? task.collaborators : [];

  const markComplete = async () => {
    await updateProjectTask(task.id, { stage: "Done" });
    refresh();
  };

  return (
    <div className="cv-page pj-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={onBack}>
          Project Tasks
        </button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{task.name}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{task.name}</h2>
        <div className="pt-toolbar-actions">
          {canManage && task.stage !== "Done" && (
            <button className="btn-outline" onClick={markComplete}>Mark Complete</button>
          )}
          {canManage && (
            <button className="btn-primary" onClick={onEdit}>Edit</button>
          )}
        </div>
      </div>

      <div className="cv-layout">
        <div className="cv-main-col">
          <div className="cv-card">
            <div className="cv-grid">
              <div className="cv-field">
                <span className="cv-label">Name</span>
                <span className="cv-value">{task.name || "--"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Stage</span>
                <span className={`pt-badge ${STAGE_CLASS[task.stage] || ""}`}>
                  {task.stage || "--"}
                </span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Project</span>
                <span className="cv-value">{task.project_name || "--"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Group</span>
                <span className="cv-value">{task.group_name || "--"}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Team</span>
                <span className="cv-value">{task.team_name || "--"}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Priority</span>
                <span className={`pt-pri ${PRIORITY_CLASS[task.priority] || ""}`}>
                  {task.priority || "--"}
                </span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Hours</span>
                <span className="cv-value">{task.hours ?? "None"}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Start Date</span>
                <span className="cv-value">{formatDate(task.date_start)}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">End Date</span>
                <span className="cv-value">{formatDate(task.date_end)}</span>
              </div>

              <div className="cv-field cv-field-full">
                <span className="cv-label">Dependent On</span>
                <span className="cv-value">{task.dependent_on_name || "None"}</span>
              </div>

              <div className="cv-field cv-field-full">
                <span className="cv-label">Description</span>
                {task.description ? (
                  <span className="cv-value">{task.description}</span>
                ) : (
                  <span className="cv-value cv-muted">None</span>
                )}
              </div>
            </div>
          </div>

          {/* Collaborators */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-blue" />
              <h3>Collaborators</h3>
              {collaborators.length > 0 && <span className="cv-section-count">{collaborators.length}</span>}
            </div>

            {collaborators.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="pj-members-grid">
                {collaborators.map((m, i) => (
                  <div key={i} className="pj-member-chip">
                    <span className="pj-member-avatar">{getInitials(m)}</span>
                    <span className="pj-member-name">{m}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sub-Tasks placeholder — not implemented yet, see chat notes */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-blue" />
              <h3>Sub-Tasks</h3>
            </div>
            <div className="cv-section-empty">No Data</div>
          </div>
        </div>

        <div className="cv-side-col">
          <div className="cv-sidebar">
            <div className="cv-field">
              <span className="cv-label">Assignee</span>
              <span className="cv-value">{task.assignee || "--"}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Owner</span>
              <span className="cv-value">{task.owner || "--"}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Created By</span>
              <span className="cv-value">{task.created_by || "--"}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Created At</span>
              <span className="cv-value">{formatDate(task.created_at)}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Modified</span>
              <span className="cv-value">{formatDate(task.updated_at)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectTaskView;