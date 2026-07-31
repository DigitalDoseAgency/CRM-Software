import React from "react";
import { STATUS_CLASS, TYPE_CLASS, formatDate } from "./documentUtils";

const DocumentView = ({ doc, canManage, onBack, onEdit, onDelete }) => {
  if (!doc) return null;

  const accounts = Array.isArray(doc.accounts) ? doc.accounts : [];

  return (
    <div className="cv-page pj-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={onBack}>
          All Documents
        </button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{doc.name}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{doc.name}</h2>
        {canManage && (
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-outline" onClick={onDelete}>Delete</button>
            <button className="btn-primary" onClick={onEdit}>Edit</button>
          </div>
        )}
      </div>

      <div className="cv-layout">
        <div className="cv-main-col">
          <div className="cv-card">
            <div className="cv-grid">
              <div className="cv-field">
                <span className="cv-label">Name</span>
                <span className="cv-value">{doc.name || "--"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Type</span>
                <span className={`pj-badge ${TYPE_CLASS[doc.type] || ""}`}>
                  {doc.type || "--"}
                </span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Status</span>
                <span className={`pj-badge ${STATUS_CLASS[doc.status] || ""}`}>
                  {doc.status || "--"}
                </span>
              </div>
              <div className="cv-field">
                <span className="cv-label">File</span>
                {doc.file_url ? (
                  <a className="link" href={doc.file_url} target="_blank" rel="noreferrer">
                    Open file
                  </a>
                ) : (
                  <span className="cv-value cv-muted">None</span>
                )}
              </div>

              <div className="cv-field">
                <span className="cv-label">Publish Date</span>
                <span className="cv-value">{formatDate(doc.publish_date)}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Expiration Date</span>
                <span className="cv-value">{formatDate(doc.expiration_date)}</span>
              </div>

              <div className="cv-field cv-field-full">
                <span className="cv-label">Description</span>
                {doc.description ? (
                  <span className="cv-value">{doc.description}</span>
                ) : (
                  <span className="cv-value cv-muted">None</span>
                )}
              </div>
            </div>
          </div>

          {/* Accounts */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-pink" />
              <h3>Accounts</h3>
              {accounts.length > 0 && <span className="cv-section-count">{accounts.length}</span>}
            </div>

            {accounts.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="pj-members-grid">
                {accounts.map((a) => (
                  <div key={a.id} className="pj-member-chip">
                    <span className="pj-member-avatar">{a.name.charAt(0).toUpperCase()}</span>
                    <span className="pj-member-name">{a.name}</span>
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
              <span className="cv-value">{doc.assigned_user_name || "--"}</span>
            </div>
            <div className="cv-field">
              <span className="cv-label">Created At</span>
              <span className="cv-value">{formatDate(doc.created_at)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentView;
