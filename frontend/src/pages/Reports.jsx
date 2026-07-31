import React, { useEffect, useState } from "react";
import { getReports, bulkDeleteReports } from "../api/reports";
import ReportDrawer from "../components/reports/ReportDrawer";
import ReportView from "../components/reports/ReportView";
import { formatDateTime } from "../components/reports/reportUtils";
import { usePermissions } from "../hooks/usePermissions";
import "../styles/reports.css";

const Reports = () => {
  const { canManage } = usePermissions(); // Only admin/hr can create, edit, or delete reports

  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewReport, setViewReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [drawer, setDrawer] = useState({
    open: false,
    mode: "create",
    report: null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await getReports();
      const list = res.data || [];
      setData(list);

      // Keep the report currently open in ReportView in sync — otherwise
      // editing a report (e.g. changing its chart_type) saves correctly
      // to the backend but the page in front of you keeps showing the
      // stale object it was opened with, so the change never appears.
      setViewReport((prev) => {
        if (!prev) return prev;
        const updated = list.find((r) => r.id === prev.id);
        return updated || prev;
      });
    } catch (err) {
      console.error("Failed to fetch reports", err);
      setLoadError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        (err.request && !err.response
          ? "Could not reach the server. Check your connection or that the backend is running."
          : null) ||
        err.message ||
        "Failed to load reports"
      );
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter((r) =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async () => {
    if (selected.length === 0) return;
    if (!window.confirm(`Delete ${selected.length} report(s)? This cannot be undone.`)) return;

    try {
      setDeleting(true);
      await bulkDeleteReports(selected);
      setSelected([]);
      await loadData();
    } catch (err) {
      console.error("Failed to delete reports:", err);
      alert(err.response?.data?.error || "Failed to delete reports");
    } finally {
      setDeleting(false);
    }
  };

  const closeDrawer = () => {
    setDrawer({ ...drawer, open: false });
  };

  return (
    <div className="crm-container">
      {viewReport ? (
        <ReportView
          report={viewReport}
          onBack={() => setViewReport(null)}
          onEdit={() =>
            setDrawer({ open: true, mode: "edit", report: viewReport })
          }
        />
      ) : (
        <>
          <div className="crm-header">
            <div>
              <h2>Reports</h2>
              <p className="crm-subtitle">Build and run reports across your CRM data.</p>
            </div>

            <div className="crm-actions">
              <div className="crm-search-wrap">
                <svg className="crm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  placeholder="Search reports"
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
                  {deleting && <span className="btn-spinner btn-spinner-dark" />}
                  {deleting ? "Deleting..." : `Delete${selected.length > 0 ? ` (${selected.length})` : ""}`}
                </button>
              )}

              {canManage && (
                <button
                  className="btn-primary"
                  onClick={() =>
                    setDrawer({ open: true, mode: "create", report: null })
                  }
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Create Report
                </button>
              )}
            </div>
          </div>

          <div className="crm-table-card">
            <div className="crm-table">
              <div className="crm-row header">
                <div></div>
                <div>Name</div>
                <div>Entity</div>
                <div>Type</div>
                <div>Created</div>
              </div>

              {loading ? (
                <div className="cv-loading">
                  <span className="cv-spinner" />
                  <span>Loading reports...</span>
                </div>
              ) : loadError ? (
                <div className="crm-empty" style={{ color: "#c0392b" }}>
                  <p><strong>Couldn't load reports:</strong> {loadError}</p>
                  <button className="btn-outline" onClick={loadData} style={{ marginTop: 10 }}>
                    Retry
                  </button>
                </div>
              ) : filteredData.length > 0 ? (
                filteredData.map((r) => (
                  <div
                    key={r.id}
                    className={`crm-row ${selected.includes(r.id) ? "is-selected" : ""}`}
                    onClick={() => setViewReport(r)}
                  >
                    <div onClick={(e) => e.stopPropagation()}>
                      {canManage && (
                        <input
                          type="checkbox"
                          checked={selected.includes(r.id)}
                          onChange={() => toggleSelect(r.id)}
                        />
                      )}
                    </div>

                    <div className="link">{r.name}</div>

                    <div>
                      <span className="type-pill">
                        <i className="type-dot" />
                        {r.entity_type}
                      </span>
                    </div>
                    <div>
                      <span className={`badge ${r.report_type === "Grid" ? "badge-active" : "badge-default"}`}>
                        {r.report_type}
                      </span>
                    </div>
                    <div className="crm-date">{formatDateTime(r.created_at)}</div>
                  </div>
                ))
              ) : (
                <div className="crm-empty">
                  <p>No reports found.</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {drawer.open && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <ReportDrawer
            {...drawer}
            onClose={closeDrawer}
            refresh={loadData}
          />
        </>
      )}
    </div>
  );
};

export default Reports;