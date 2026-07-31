import React, { useEffect, useState } from "react";
import { getDocuments, deleteDocument } from "../api/documents";
import DocumentDrawer from "../components/documents/DocumentDrawer";
import DocumentView from "../components/documents/DocumentView";
import { STATUS_CLASS, TYPE_CLASS, formatDate } from "../components/documents/documentUtils";
import usePermissions from "../hooks/usePermissions";
import "../styles/documents.css";

const Documents = () => {
  const [data, setData] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewDoc, setViewDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const { canManage } = usePermissions();
  const [drawer, setDrawer] = useState({
    open: false,
    mode: "create",
    document: null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getDocuments();
      const docs = res.data || [];
      setData(docs);
      setViewDoc((prevViewDoc) => {
        if (!prevViewDoc) return null;
        return docs.find((d) => d.id === prevViewDoc.id) || null;
      });
    } catch (err) {
      console.error("Failed to fetch documents", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter((d) =>
    (d.name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async (idsOverride) => {
    if (!canManage) return;
    const ids = idsOverride || selected;
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} document(s)? This cannot be undone.`)) return;
    try {
      for (let id of ids) {
        await deleteDocument(id);
      }
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete document(s)");
    }
    setSelected([]);
    setViewDoc(null);
    loadData();
  };

  const closeDrawer = () => {
    setDrawer({ ...drawer, open: false });
  };

  return (
    <div className="crm-container pj-container">
      {viewDoc ? (
        <DocumentView
          doc={viewDoc}
          canManage={canManage}
          onBack={() => setViewDoc(null)}
          onEdit={() => setDrawer({ open: true, mode: "edit", document: viewDoc })}
          onDelete={() => handleDelete([viewDoc.id])}
        />
      ) : (
        <>
          <div className="crm-header">
            <div>
              <h2>Documents</h2>
              <p className="crm-subtitle">Store contracts, proposals, and templates linked to your accounts.</p>
            </div>

            <div className="crm-actions">
              <div className="crm-search-wrap">
                <svg className="crm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  placeholder="Search documents"
                  className="crm-search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {canManage && (
                <>
                  <button
                    className="btn-outline"
                    onClick={() => handleDelete()}
                    disabled={selected.length === 0}
                  >
                    Delete{selected.length > 0 ? ` (${selected.length})` : ""}
                  </button>

                  <button
                    className="btn-primary"
                    onClick={() => setDrawer({ open: true, mode: "create", document: null })}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Create Document
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="crm-table-card">
            {loading ? (
              <div className="table-loading">
                <div className="loading-spinner" />
                Loading documents...
              </div>
            ) : filteredData.length === 0 ? (
              <div className="crm-empty">
                <p>No documents found.</p>
              </div>
            ) : (
              <div className="crm-table doc-table">
                <div className="crm-row doc-row header">
                  {canManage ? <div></div> : <div></div>}
                  <div>Name</div>
                  <div>Type</div>
                  <div>Status</div>
                  <div>Accounts</div>
                  <div>Assigned User</div>
                  <div>Expires</div>
                </div>

                {filteredData.map((d) => (
                  <div
                    key={d.id}
                    className={`crm-row doc-row ${selected.includes(d.id) ? "is-selected" : ""}`}
                    onClick={() => setViewDoc(d)}
                  >
                    <div onClick={(e) => e.stopPropagation()}>
                      {canManage && (
                        <input
                          type="checkbox"
                          checked={selected.includes(d.id)}
                          onChange={() => toggleSelect(d.id)}
                        />
                      )}
                    </div>

                    <div className="doc-name-cell">
                      <span className="doc-file-icon">📄</span>
                      <span className="link">{d.name}</span>
                    </div>

                    <div>
                      <span className={`pj-badge ${TYPE_CLASS[d.type] || ""}`}>{d.type || "--"}</span>
                    </div>

                    <div>
                      <span className={`pj-badge ${STATUS_CLASS[d.status] || ""}`}>{d.status || "--"}</span>
                    </div>

                    <div className="cv-muted doc-accounts-cell">
                      {(d.accounts || []).length > 0
                        ? d.accounts.map((a) => a.name).join(", ")
                        : "--"}
                    </div>

                    <div className="cv-muted">{d.assigned_user_name || "--"}</div>

                    <div className="crm-date">{formatDate(d.expiration_date)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {drawer.open && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <DocumentDrawer {...drawer} onClose={closeDrawer} refresh={loadData} />
        </>
      )}
    </div>
  );
};

export default Documents;
