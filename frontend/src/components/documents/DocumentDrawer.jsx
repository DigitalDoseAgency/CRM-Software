import React, { useEffect, useState } from "react";
import { uploadDocument, updateDocument, getAccountsForLinking } from "../../api/documents";
import usePermissions from "../../hooks/usePermissions";

const TYPES = ["Contract", "Invoice", "Proposal", "Report", "Certificate", "Other"];
const STATUSES = ["Draft", "Active", "Expired", "Archived"];

const EMPTY_FORM = {
  document_name: "",
  type: "Contract",
  status: "Draft",
  publish_date: "",
  expiration_date: "",
  description: "",
};

const DocumentDrawer = ({ mode, document: doc, onClose, refresh }) => {
  const { canManage } = usePermissions();
  const isView = mode === "view" || !canManage;
  const isEdit = mode === "edit" && canManage;

  const [form, setForm] = useState(EMPTY_FORM);
  const [accounts, setAccounts] = useState([]);
  const [accountIds, setAccountIds] = useState([]);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getAccountsForLinking()
      .then((res) => setAccounts(res.data || []))
      .catch((err) => console.error("Failed to load accounts", err));
  }, []);

  useEffect(() => {
    if (doc) {
      setForm({
        document_name: doc.name || "",
        type: doc.type || "Contract",
        status: doc.status || "Draft",
        publish_date: doc.publish_date || "",
        expiration_date: doc.expiration_date || "",
        description: doc.description || "",
      });
      setAccountIds((doc.accounts || []).map((a) => a.id));
    } else {
      setForm(EMPTY_FORM);
      setAccountIds([]);
    }
    setFile(null);
    setError("");
  }, [doc]);

  const handleChange = (e) => {
    if (isView) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleAccount = (id) => {
    if (isView) return;
    setAccountIds((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const handleFile = (e) => setFile(e.target.files[0] || null);

  const handleSubmit = async () => {
    if (!canManage) {
      setError("Permission denied. Only Admin and HR can save documents.");
      return;
    }
    if (!form.document_name.trim()) {
      setError("Document name is required");
      return;
    }
    if (mode === "create" && !file) {
      setError("Please attach a file");
      return;
    }

    const fd = new FormData();
    fd.append("document_name", form.document_name);
    fd.append("type", form.type);
    fd.append("status", form.status);
    fd.append("publish_date", form.publish_date);
    fd.append("expiration_date", form.expiration_date);
    fd.append("description", form.description);
    fd.append("account_ids_submitted", "true");
    accountIds.forEach((id) => fd.append("account_ids", id));
    if (file) fd.append("file", file);

    try {
      setSaving(true);
      if (isEdit) {
        await updateDocument(doc.id, fd);
      } else {
        await uploadDocument(fd);
      }
      refresh();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save document");
    } finally {
      setSaving(false);
    }
  };

  const title =
    !canManage || mode === "view"
      ? "View Document"
      : mode === "create"
      ? "New Document"
      : "Edit Document";

  return (
    <div className="drawer pj-drawer doc-drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">Document</span>
          <h3>{title}</h3>
        </div>

        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className={`drawer-body ${isView ? "is-view" : ""}`}>
        <div className="field">
          <label>Document Name</label>
          <input
            name="document_name"
            value={form.document_name}
            placeholder="e.g. Vendor Service Agreement"
            onChange={handleChange}
            disabled={isView}
          />
        </div>

        <div className="grid">
          <div className="field">
            <label>Type</label>
            <select name="type" value={form.type} onChange={handleChange} disabled={isView}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Status</label>
            <select name="status" value={form.status} onChange={handleChange} disabled={isView}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="grid">
          <div className="field">
            <label>Publish Date</label>
            <input
              type="date"
              name="publish_date"
              value={form.publish_date || ""}
              onChange={handleChange}
              disabled={isView}
            />
          </div>
          <div className="field">
            <label>Expiration Date</label>
            <input
              type="date"
              name="expiration_date"
              value={form.expiration_date || ""}
              onChange={handleChange}
              disabled={isView}
            />
          </div>
        </div>

        <div className="field">
          <label>File{mode === "create" ? " *" : ""}</label>
          {!isView && (
            <>
              <input type="file" onChange={handleFile} />
              {isEdit && <span className="doc-file-hint">Leave empty to keep the current file.</span>}
            </>
          )}
          {isView && (
            doc?.file_url ? (
              <a className="doc-file-link" href={doc.file_url} target="_blank" rel="noreferrer">
                View current file
              </a>
            ) : (
              <span className="cv-value cv-muted">None</span>
            )
          )}
        </div>

        <div className="field">
          <label>Accounts</label>
          <div className="doc-accounts-picker">
            {accounts.length === 0 && <span className="cv-value cv-muted">No accounts found.</span>}
            {accounts.map((acc) => {
              const checked = accountIds.includes(acc.id);
              if (isView && !checked) return null;
              return (
                <label key={acc.id} className={`doc-account-chip ${checked ? "is-checked" : ""}`}>
                  {!isView && (
                    <input type="checkbox" checked={checked} onChange={() => toggleAccount(acc.id)} />
                  )}
                  {acc.name}
                </label>
              );
            })}
            {isView && accountIds.length === 0 && <span className="cv-value cv-muted">None</span>}
          </div>
        </div>

        <div className="field">
          <label>Description</label>
          <textarea
            name="description"
            value={form.description || ""}
            onChange={handleChange}
            disabled={isView}
            rows={4}
            className="pj-textarea"
          />
        </div>

        {error && <div className="doc-error">{error}</div>}
      </div>

      <div className="drawer-footer">
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        {!isView && (
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? (
              <>
                <span className="btn-spinner" />
                Saving...
              </>
            ) : (
              "Save Document"
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default DocumentDrawer;
