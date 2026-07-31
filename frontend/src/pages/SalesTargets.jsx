import React, { useEffect, useState } from "react";
import {
  getSalesTargets,
  bulkDeleteSalesTargets,
} from "../api/salesTargets";
import SalesTargetDrawer from "../components/salesTargets/SalesTargetDrawer";
import SalesTargetView from "../components/salesTargets/SalesTargetView";
import { STATUS_CLASS, formatDate, formatCurrency, progressBarColor } from "../components/salesTargets/salesTargetUtils";
import { useCurrentUser, isAdminRole } from "../hooks/useCurrentUser";
import "../styles/salesTargets.css";

const SalesTargets = () => {
  const { user } = useCurrentUser();
  const canManage = isAdminRole(user?.role); // Only admin/hr can create, edit, or delete sales targets

  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewTarget, setViewTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [drawer, setDrawer] = useState({
    open: false,
    mode: "create",
    target: null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await getSalesTargets();
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch sales targets", err);
      setLoadError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        (err.request && !err.response
          ? "Could not reach the server. Check your connection or that the backend is running."
          : null) ||
        err.message ||
        "Failed to load sales targets"
      );
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter((t) =>
    (t.name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async () => {
    if (selected.length === 0) return;
    if (!window.confirm(`Delete ${selected.length} sales target(s)? This cannot be undone.`)) return;

    try {
      setDeleting(true);
      await bulkDeleteSalesTargets(selected);
      setSelected([]);
      await loadData();
    } catch (err) {
      console.error("Failed to delete sales targets:", err);
      alert(err.response?.data?.error || "Failed to delete sales targets");
    } finally {
      setDeleting(false);
    }
  };

  const closeDrawer = () => {
    setDrawer({ ...drawer, open: false });
    setViewTarget(null);
  };

  return (
    <div className="crm-container st-container">
      {viewTarget ? (
        <SalesTargetView
          target={viewTarget}
          onBack={() => setViewTarget(null)}
          onEdit={() =>
            setDrawer({ open: true, mode: "edit", target: viewTarget })
          }
        />
      ) : (
        <>
          <div className="crm-header">
            <div>
              <h2>Sales Target</h2>
              <p className="crm-subtitle">Track quota progress for every rep and team, in one place.</p>
            </div>

            <div className="crm-actions">
              <div className="crm-search-wrap">
                <svg className="crm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  placeholder="Search sales targets"
                  className="crm-search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {canManage && (
                <button
                  className="btn-outline"
                  onClick={handleDelete}
                  disabled={selected.length === 0 || deleting}
                >
                  {deleting && <span className="btn-spinner" style={{ borderTopColor: "#c0392b", border: "2px solid rgba(192,57,43,0.25)" }} />}
                  {deleting ? "Deleting..." : `Delete${selected.length > 0 ? ` (${selected.length})` : ""}`}
                </button>
              )}

              {canManage && (
                <button
                  className="btn-primary"
                  onClick={() =>
                    setDrawer({ open: true, mode: "create", target: null })
                  }
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  New Sales Target
                </button>
              )}
            </div>
          </div>

          <div className="crm-table-card">
            <div className="crm-table st-table">
              <div className="crm-row st-row header">
                <div></div>
                <div>Name</div>
                <div>Assigned / Team</div>
                <div>Target</div>
                <div>Progress</div>
                <div>Status</div>
                <div>Period</div>
              </div>

              {loading ? (
                <div className="table-loading">
                  <div className="loading-spinner" />
                  Loading sales targets...
                </div>
              ) : loadError ? (
                <div className="crm-empty" style={{ color: "#c0392b" }}>
                  <p><strong>Couldn't load sales targets:</strong> {loadError}</p>
                  <button className="btn-outline" onClick={loadData} style={{ marginTop: 10 }}>
                    Retry
                  </button>
                </div>
              ) : filteredData.length > 0 ? (
                filteredData.map((t) => {
                  const percent = t.progress_percent;
                  const clamped = percent === null || percent === undefined ? 0 : Math.min(percent, 100);

                  return (
                    <div
                      key={t.id}
                      className={`crm-row st-row ${selected.includes(t.id) ? "is-selected" : ""}`}
                      onClick={() => setViewTarget(t)}
                    >
                      <div onClick={(e) => e.stopPropagation()}>
                        {canManage && (
                          <input
                            type="checkbox"
                            checked={selected.includes(t.id)}
                            onChange={() => toggleSelect(t.id)}
                          />
                        )}
                      </div>

                      <div className="link">{t.name}</div>

                      <div className="st-assigned-cell">
                        <span className="st-assigned-name">{t.assigned_user || "--"}</span>
                        <span className="st-assigned-team">{t.team || ""}</span>
                      </div>

                      <div className="st-amounts-cell">
                        <span>{formatCurrency(t.achieved_amount)}</span>
                        <span className="st-amounts-sep">/</span>
                        <span className="cv-muted">{formatCurrency(t.target_amount)}</span>
                      </div>

                      <div className="st-progress-cell">
                        <div className="st-progress-track st-progress-track-sm">
                          <div
                            className="st-progress-fill"
                            style={{
                              width: `${clamped}%`,
                              background: progressBarColor(percent),
                            }}
                          />
                        </div>
                        <span className="st-progress-pct">
                          {percent === null || percent === undefined ? "--" : `${percent}%`}
                        </span>
                      </div>

                      <div>
                        <span className={`st-badge ${STATUS_CLASS[t.status] || ""}`}>
                          {t.status || "--"}
                        </span>
                      </div>

                      <div className="crm-date">
                        {formatDate(t.start_date)} – {formatDate(t.end_date)}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="crm-empty">
                  <p>No sales targets found.</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {drawer.open && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <SalesTargetDrawer
            {...drawer}
            onClose={closeDrawer}
            refresh={loadData}
          />
        </>
      )}
    </div>
  );
};

export default SalesTargets;