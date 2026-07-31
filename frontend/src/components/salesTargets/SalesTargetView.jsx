import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { STATUS_CLASS, formatDate, formatCurrency, progressBarColor } from "./salesTargetUtils";
import { getContacts } from "../../api/contacts";
import { getLeads } from "../../api/leads";
import { getAccounts } from "../../api/accounts";
import { getUsers } from "../../api/users";
import { useCurrentUser, isAdminRole } from "../../hooks/useCurrentUser";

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

// Contacts/Leads/Accounts/Users have no FK back to sales_targets — the only
// shared field is assigned_user (contacts use `assigned_to`, leads/accounts
// use `assigned_user`). We match on that (case-insensitive) as a stand-in
// relation. Swap this for a real join table if/when one exists.
const norm = (v) => (v || "").toString().trim().toLowerCase();

const matchesAssignee = (recordAssignee, targetAssignee) => {
  if (!targetAssignee) return false;
  return norm(recordAssignee) === norm(targetAssignee);
};

const SalesTargetView = ({ target, onBack, onEdit }) => {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const canManage = isAdminRole(user?.role);

  const [contacts, setContacts] = useState([]);
  const [leads, setLeads] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  useEffect(() => {
    if (!target) {
      setLoadingRelated(false);
      return;
    }

    let cancelled = false;
    setLoadingRelated(true);

    const contactIds = target.contact_ids || [];
    const leadIds = target.lead_ids || [];
    const accountIds = target.account_ids || [];

    Promise.all([
      getContacts().catch(() => ({ data: [] })),
      getLeads().catch(() => ({ data: [] })),
      getAccounts().catch(() => ({ data: [] })),
      target.assigned_user ? getUsers().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ]).then(([contactsRes, leadsRes, accountsRes, usersRes]) => {
      if (cancelled) return;

      const allContacts = contactsRes.data || [];
      const allLeads = leadsRes.data || [];
      const allAccounts = accountsRes.data || [];
      const allUsers = usersRes.data || [];

      // Contacts/Leads/Accounts are now linked by explicit ID (picked in the
      // create/edit drawer), not by fuzzy-matching assigned_user names.
      setContacts(allContacts.filter((c) => contactIds.includes(c.id)));
      setLeads(allLeads.filter((l) => leadIds.includes(l.id)));
      setAccounts(allAccounts.filter((a) => accountIds.includes(a.id)));
      setUsers(allUsers.filter((u) => matchesAssignee(u.fullname, target.assigned_user) || matchesAssignee(u.username, target.assigned_user)));

      setLoadingRelated(false);
    });

    return () => {
      cancelled = true;
    };
  }, [target?.id]);

  if (!target) return null;

  const percent = target.progress_percent;
  const clampedPercent = percent === null || percent === undefined ? 0 : Math.min(percent, 100);

  return (
    <div className="cv-page st-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={onBack}>
          All Sales Targets
        </button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{target.name}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{target.name}</h2>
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
                <span className="cv-value">{target.name || "--"}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Status</span>
                <span className={`st-badge ${STATUS_CLASS[target.status] || ""}`}>
                  {target.status || "--"}
                </span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Target Amount</span>
                <span className="cv-value">{formatCurrency(target.target_amount)}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">Achieved Amount</span>
                <span className="cv-value">{formatCurrency(target.achieved_amount)}</span>
              </div>

              <div className="cv-field">
                <span className="cv-label">Start Date</span>
                <span className="cv-value">{formatDate(target.start_date)}</span>
              </div>
              <div className="cv-field">
                <span className="cv-label">End Date</span>
                <span className="cv-value">{formatDate(target.end_date)}</span>
              </div>

              <div className="cv-field cv-field-full">
                <span className="cv-label">Progress</span>
                <div className="st-progress-track">
                  <div
                    className="st-progress-fill"
                    style={{
                      width: `${clampedPercent}%`,
                      background: progressBarColor(percent),
                    }}
                  />
                </div>
                <span className="st-progress-label">
                  {percent === null || percent === undefined ? "No target amount set" : `${percent}% achieved`}
                </span>
              </div>

              <div className="cv-field cv-field-full">
                <span className="cv-label">Description</span>
                {target.description ? (
                  <span className="cv-value">{target.description}</span>
                ) : (
                  <span className="cv-value cv-muted">None</span>
                )}
              </div>
            </div>
          </div>

          {/* Contacts */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-blue" />
              <h3>Contacts</h3>
              {contacts.length > 0 && <span className="cv-section-count">{contacts.length}</span>}
            </div>

            {loadingRelated ? (
              <div className="cv-loading">
                <span className="cv-spinner" />
                <span>Loading contacts...</span>
              </div>
            ) : contacts.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="cv-related-list">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="cv-related-row"
                    onClick={() => navigate(`/contacts/${c.id}`)}
                  >
                    <span className="cv-related-name">{c.full_name || "--"}</span>
                    <span className="cv-related-sub">{c.account_name || "--"}</span>
                    <span className="cv-related-sub">{c.email || "--"}</span>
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
              {leads.length > 0 && <span className="cv-section-count">{leads.length}</span>}
            </div>

            {loadingRelated ? (
              <div className="cv-loading">
                <span className="cv-spinner" />
                <span>Loading leads...</span>
              </div>
            ) : leads.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="cv-related-list">
                {leads.map((l) => (
                  <div
                    key={l.id}
                    className="cv-related-row"
                    onClick={() => navigate(`/leads/${l.id}`)}
                  >
                    <span className="cv-related-name">{l.full_name || "--"}</span>
                    <span className="cv-related-sub">{l.status || "--"}</span>
                    <span className="cv-related-sub">{l.email || "--"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Accounts */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-amber" />
              <h3>Accounts</h3>
              {accounts.length > 0 && <span className="cv-section-count">{accounts.length}</span>}
            </div>

            {loadingRelated ? (
              <div className="cv-loading">
                <span className="cv-spinner" />
                <span>Loading accounts...</span>
              </div>
            ) : accounts.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="cv-related-list">
                {accounts.map((a) => (
                  <div
                    key={a.id}
                    className="cv-related-row"
                    onClick={() => navigate(`/accounts/${a.id}`)}
                  >
                    <span className="cv-related-name">{a.name || "--"}</span>
                    <span className="cv-related-sub">{a.industry || "--"}</span>
                    <span className="cv-related-sub">{a.email || "--"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Users */}
          <div className="cv-section">
            <div className="cv-section-head">
              <span className="cv-dot cv-dot-green" />
              <h3>Users</h3>
              {users.length > 0 && <span className="cv-section-count">{users.length}</span>}
            </div>

            {loadingRelated ? (
              <div className="cv-loading">
                <span className="cv-spinner" />
                <span>Loading users...</span>
              </div>
            ) : users.length === 0 ? (
              <div className="cv-section-empty">No Data</div>
            ) : (
              <div className="cv-related-list">
                {users.map((u) => (
                  <div key={u.id} className="cv-related-row">
                    <span className="cv-related-name">{u.fullname || "--"}</span>
                    <span className="cv-related-sub">{u.role || "--"}</span>
                    <span className="cv-related-sub">{u.email || "--"}</span>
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
              {target.assigned_user ? (
                <div className="cv-user">
                  <span className="cv-user-avatar">{getInitials(target.assigned_user)}</span>
                  <span className="cv-value">{target.assigned_user}</span>
                </div>
              ) : (
                <span className="cv-value cv-muted">Unassigned</span>
              )}
            </div>

            <div className="cv-field">
              <span className="cv-label">Team</span>
              <span className={`cv-value ${target.team ? "" : "cv-muted"}`}>
                {target.team || "None"}
              </span>
            </div>
          </div>

          {/* Overview stats — counts of related records matched by assigned_user */}
          <div className="cv-sidebar">
            <div className="cv-section-head">
              <h3>Overview</h3>
            </div>

            <div className="st-stats-grid">
              <div className="st-stat-card">
                <span className="st-stat-value">{loadingRelated ? "--" : contacts.length}</span>
                <span className="st-stat-label">Contacts</span>
              </div>
              <div className="st-stat-card">
                <span className="st-stat-value">{loadingRelated ? "--" : leads.length}</span>
                <span className="st-stat-label">Leads</span>
              </div>
              <div className="st-stat-card">
                <span className="st-stat-value">{loadingRelated ? "--" : accounts.length}</span>
                <span className="st-stat-label">Accounts</span>
              </div>
              <div className="st-stat-card">
                <span className="st-stat-value">{loadingRelated ? "--" : users.length}</span>
                <span className="st-stat-label">Users</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesTargetView;