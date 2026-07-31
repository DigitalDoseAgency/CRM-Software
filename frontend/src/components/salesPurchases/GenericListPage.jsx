import React, { useEffect, useState } from "react";
import { listRecords, deleteRecord, fetchOptions } from "../../api/salesPurchases";
import GenericDrawer from "./GenericDrawer";
import GenericView from "./GenericView";
import { badgeStyle } from "./badgeStyle";

const formatDate = (value) => {
  if (!value) return "--";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const GenericListPage = ({ config }) => {
  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [partyMaps, setPartyMaps] = useState({});
  const [viewRecord, setViewRecord] = useState(null);
  const [drawer, setDrawer] = useState({ open: false, mode: "create", record: null });

  useEffect(() => {
    loadData();
    loadPartyMaps();
    setSelected([]);
    setViewRecord(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.endpoint]);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await listRecords(config.endpoint);
      setData(res.data);
    } catch (err) {
      console.error("Failed to load", config.endpoint, err);
    } finally {
      setLoading(false);
    }
  };

  const loadPartyMaps = async () => {
    const endpoints = new Set();
    (config.columns || []).forEach((c) => c.partyEndpoint && endpoints.add(c.partyEndpoint));
    (config.fields || []).forEach((f) => f.partyEndpoint && endpoints.add(f.partyEndpoint));
    const maps = {};
    for (const ep of endpoints) {
      try {
        const res = await fetchOptions(ep);
        const map = {};
        res.data.forEach((r) => { map[r.id] = r.name || r.number || (r.first_name && `${r.first_name} ${r.last_name || ""}`.trim()); });
        maps[ep] = map;
      } catch (err) {
        console.error("Failed to load options for", ep, err);
      }
    }
    setPartyMaps(maps);
  };

  const filtered = data.filter((r) =>
    JSON.stringify(r).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelect = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleDelete = async (idsOverride) => {
    const ids = idsOverride || selected;
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} record(s)? This cannot be undone.`)) return;
    for (let id of ids) {
      await deleteRecord(config.endpoint, id);
    }
    setSelected([]);
    setViewRecord(null);
    loadData();
  };

  const closeDrawer = () => setDrawer({ ...drawer, open: false });

  // Re-syncs the currently viewed record after a successful edit save, so
  // the view screen shows the new data immediately instead of a stale copy
  // (previously this only reloaded the list's `data`, leaving `viewRecord` -
  // a separate snapshot taken when the row was first clicked - untouched
  // until you backed out to the list and reopened the record).
  const refreshAndSync = async () => {
    const res = await listRecords(config.endpoint);
    setData(res.data);
    setViewRecord((prev) => {
      if (!prev) return prev;
      return res.data.find((r) => r.id === prev.id) || prev;
    });
  };

  const renderCell = (row, col) => {
    const value = row[col.key];
    if (col.type === "party") {
      const label = partyMaps[col.partyEndpoint]?.[value];
      return label || (value != null ? `#${value}` : "--");
    }
    if (col.type === "badge") {
      const style = badgeStyle(value);
      return (
        <span className="sp-badge" style={{ color: style.color, background: style.bg }}>
          {value || "--"}
        </span>
      );
    }
    if (col.type === "date") return formatDate(value);
    if (col.type === "currency") return value != null ? `₹${Number(value).toFixed(2)}` : "--";
    return value || "--";
  };

  // Drawer JSX is shared between the list view and the detail view so that
  // opening it from GenericView's Edit button (while viewRecord is still set)
  // actually renders it instead of being skipped by an early return.
  const drawerNode = drawer.open && (
    <>
      <div className="drawer-backdrop" onClick={closeDrawer} />
      <GenericDrawer config={config} {...drawer} onClose={closeDrawer} refresh={refreshAndSync} />
    </>
  );

  if (viewRecord) {
    return (
      <>
        <GenericView
          config={config}
          record={viewRecord}
          partyMaps={partyMaps}
          onBack={() => setViewRecord(null)}
          onEdit={() => setDrawer({ open: true, mode: "edit", record: viewRecord })}
          onDelete={() => handleDelete([viewRecord.id])}
        />
        {drawerNode}
      </>
    );
  }

  return (
    <div className="crm-container pj-container sp-container">
      <div className="crm-header">
        <div>
          <h2>{config.label}</h2>
          <p className="crm-subtitle">{config.description || `Manage your ${config.label.toLowerCase()}.`}</p>
        </div>

        <div className="crm-actions">
          <div className="crm-search-wrap">
            <svg className="crm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              placeholder={`Search ${config.label.toLowerCase()}`}
              className="crm-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button className="btn-outline" onClick={() => handleDelete()} disabled={selected.length === 0}>
            Delete{selected.length > 0 ? ` (${selected.length})` : ""}
          </button>

          <button className="btn-primary" onClick={() => setDrawer({ open: true, mode: "create", record: null })}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Create {config.singularLabel || config.label.replace(/s$/, "")}
          </button>
        </div>
      </div>

      <div className="crm-table-card">
        {loading ? (
          <div className="table-loading">
            <div className="loading-spinner" />
            Loading {config.label.toLowerCase()}...
          </div>
        ) : filtered.length === 0 ? (
          <div className="crm-empty">
            <p>No {config.label.toLowerCase()} found.</p>
          </div>
        ) : (
          <div className="crm-table sp-table" style={{ "--sp-cols": config.columns.length }}>
            <div className="crm-row sp-row header">
              <div></div>
              {config.columns.map((c) => (
                <div key={c.key}>{c.label}</div>
              ))}
            </div>

            {filtered.map((row) => (
              <div
                key={row.id}
                className={`crm-row sp-row ${selected.includes(row.id) ? "is-selected" : ""}`}
                onClick={() => setViewRecord(row)}
              >
                <div onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" checked={selected.includes(row.id)} onChange={() => toggleSelect(row.id)} />
                </div>
                {config.columns.map((c, i) => (
                  <div key={c.key} className={i === 0 ? "link" : "cv-muted"}>
                    {renderCell(row, c)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {drawerNode}
    </div>
  );
};

export default GenericListPage;