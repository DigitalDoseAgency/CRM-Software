import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getCases, updateCase } from "../../api/cases";
import AddCaseModal from "./AddCase";
import { usePermissions } from "../../hooks/usePermissions";
import "../../styles/case-details.css";

/* ══════════════════════════════════════════
   NEW CASE MODAL
══════════════════════════════════════════ */
export const NewCaseModal = ({ onClose, onSave, accounts = [], users = [] }) => {
  const [form, setForm] = useState({
    name: "",
    assignedUser: "",
    type: "",
    contact: "",
    status: "",
    account: "",
    priority: "",
    description: "",
  });

  const editorRef = useRef(null);

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSave = () => {
    onSave?.(form);
  };

  const execCmd = (cmd, value = null) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
  };

  return (
    <div className="nc-overlay" onClick={onClose}>
      <div className="nc-panel" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="nc-header">
          <span className="nc-title">New Case</span>
        </div>

        {/* Body */}
        <div className="nc-body">

          {/* Row 1: Name + Assigned User */}
          <div className="nc-row">
            <input
              className="nc-input"
              placeholder="Name"
              value={form.name}
              onChange={set("name")}
            />
            <div className="nc-select-wrap">
              <select
                className={`nc-select${form.assignedUser ? " has-value" : ""}`}
                value={form.assignedUser}
                onChange={set("assignedUser")}
              >
                <option value="">Assigned User</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
              <span className="nc-chevron">▾</span>
            </div>
          </div>

          {/* Row 2: Type + Contact */}
          <div className="nc-row">
            <div className="nc-select-wrap">
              <select
                className={`nc-select${form.type ? " has-value" : ""}`}
                value={form.type}
                onChange={set("type")}
              >
                <option value="">Type</option>
                <option value="Question">Question</option>
                <option value="Incident">Incident</option>
                <option value="Problem">Problem</option>
                <option value="Feature Request">Feature Request</option>
              </select>
              <span className="nc-chevron">▾</span>
            </div>
            <div className="nc-select-wrap">
              <select
                className={`nc-select${form.contact ? " has-value" : ""}`}
                value={form.contact}
                onChange={set("contact")}
              >
                <option value="">Contact</option>
              </select>
              <span className="nc-chevron">▾</span>
            </div>
          </div>

          {/* Row 3: Status + Account (with clear X) */}
          <div className="nc-row">
            <div className="nc-select-wrap">
              <select
                className={`nc-select${form.status ? " has-value" : ""}`}
                value={form.status}
                onChange={set("status")}
              >
                <option value="">Status</option>
                <option value="New">New</option>
                <option value="Pending">Pending</option>
                <option value="Closed">Closed</option>
              </select>
              <span className="nc-chevron">▾</span>
            </div>
            <div className="nc-account-wrap">
              <select
                className={`nc-select${form.account ? " has-value" : ""}`}
                value={form.account}
                onChange={set("account")}
              >
                <option value="">Account</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
              <span className="nc-account-icons">
                <span>▾</span>
                {form.account && (
                  <span
                    style={{ cursor: "pointer", pointerEvents: "all", color: "#aaa" }}
                    onClick={() => setForm((f) => ({ ...f, account: "" }))}
                  >
                    ✕
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Row 4: Priority (half-width) */}
          <div className="nc-row">
            <div className="nc-select-wrap">
              <select
                className={`nc-select${form.priority ? " has-value" : ""}`}
                value={form.priority}
                onChange={set("priority")}
              >
                <option value="">Priority</option>
                <option value="Urgent">Urgent</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <span className="nc-chevron">▾</span>
            </div>
            <div /> {/* empty cell */}
          </div>

          {/* Rich-text editor */}
          <div className="nc-editor-wrap">
            {/* Toolbar */}
            <div className="nc-editor-toolbar">
              {/* Undo / Redo */}
              <button className="nc-tb-btn" title="Undo" onClick={() => execCmd("undo")}>↩</button>
              <button className="nc-tb-btn" title="Redo" onClick={() => execCmd("redo")}>↪</button>

              <div className="nc-tb-sep" />

              {/* Font selector */}
              <span className="nc-tb-font">
                Sans Serif <span style={{ fontSize: 9, marginLeft: 2 }}>▾</span>
              </span>

              <div className="nc-tb-sep" />

              {/* Bold / Italic / Underline */}
              <button className="nc-tb-btn" title="Bold" onClick={() => execCmd("bold")}><b>B</b></button>
              <button className="nc-tb-btn" title="Italic" onClick={() => execCmd("italic")}><i>I</i></button>
              <button className="nc-tb-btn" title="Underline" onClick={() => execCmd("underline")}><u>U</u></button>

              <div className="nc-tb-sep" />

              {/* Align */}
              <button className="nc-tb-btn" title="Align">≡ <span style={{ fontSize: 8 }}>▾</span></button>

              <div className="nc-tb-sep" />

              {/* Lists */}
              <button className="nc-tb-btn" title="Bullet list" onClick={() => execCmd("insertUnorderedList")}>☰</button>
              <button className="nc-tb-btn" title="Ordered list" onClick={() => execCmd("insertOrderedList")}>⋮</button>

              {/* Right-side controls */}
              <div className="nc-tb-right">
                <button className="nc-tb-btn" title="Minimize">─</button>
                <button className="nc-tb-btn" title="Expand">⤢</button>
                <button className="nc-tb-btn" title="Close" onClick={onClose}>✕</button>
              </div>
            </div>

            {/* Editable area */}
            <div
              ref={editorRef}
              className="nc-editor-body"
              contentEditable
              suppressContentEditableWarning
              data-placeholder="Write description…"
              onInput={(e) =>
                setForm((f) => ({ ...f, description: e.currentTarget.innerHTML }))
              }
            />

            {/* Attachment bar */}
            <div className="nc-attach-bar">
              <button className="nc-attach-btn" title="Attach file">📎</button>
              <button className="nc-attach-btn" title="Insert link">🔗</button>
              <button className="nc-attach-btn" title="Insert image">🖼</button>
              <button className="nc-attach-btn" title="Insert text">A</button>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="nc-footer">
          <button className="nc-cancel-btn" onClick={onClose}>Cancel</button>
          <button className="nc-save-btn" onClick={handleSave}>Save</button>
        </div>

      </div>
    </div>
  );
};

/* ══════════════════════════════════════════
   CASE DETAIL PAGE
══════════════════════════════════════════ */
const CaseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { canManage } = usePermissions();

  // ── Edit modal state ──
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchCase = async () => {
      try {
        const res = await getCases();
        const found = res.data.find((c) => String(c.id) === String(id));
        setCaseData(found || null);
      } catch (err) {
        console.error("Failed to fetch case", err);
      } finally {
        setLoading(false);
      }
    };
    fetchCase();
  }, [id]);

  const handleOpenEdit = () => {
    if (!caseData) return;
    // Pre-fill using the same field names AddCaseModal/the backend expect —
    // account_id/assigned_user_id (raw ids), not the resolved display names.
    setEditForm({
      title: caseData.title || "",
      type: caseData.type || "Question",
      status: caseData.status || "New",
      priority: caseData.priority || "Normal",
      contact: caseData.contact || "",
      assigned_user_id: caseData.assigned_user_id || "",
      account_id: caseData.account_id || "",
      description: caseData.description || "",
    });
    setShowEditModal(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSave = async () => {
    try {
      setSaving(true);
      const res = await updateCase(id, editForm);
      setCaseData(res.data); // backend re-resolves assigned_user / account_name for us
      setShowEditModal(false);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update case");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="cd-loading">
        <div className="cd-spinner" />
        Loading…
      </div>
    );

  if (!caseData)
    return (
      <div className="cd-loading">
        <p>Case not found.</p>
        <button className="cd-edit-btn" onClick={() => navigate("/cases")}>
          Back to Cases
        </button>
      </div>
    );

  const initials = caseData.assigned_user
    ?.split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="cd-page">
      <div className="cd-scroll">

        {/* Breadcrumb */}
        <div className="cd-topbar">
          <div className="cd-breadcrumb">
            <span className="cd-dot" />
            <span className="cd-breadcrumb-link" onClick={() => navigate("/cases")}>
              Cases
            </span>
            <span className="cd-breadcrumb-sep">›</span>
            <span className="cd-breadcrumb-current">{caseData.title}</span>
          </div>
          {canManage && (
            <button className="cd-edit-btn" onClick={handleOpenEdit}>Edit</button>
          )}
        </div>

        <div className="cd-content">

          {/* ── LEFT ── */}
          <div className="cd-left">

            {/* Main info card */}
            <div className="cd-card">
              <div className="cd-grid">
                <div className="cd-field">
                  <span className="cd-label">Name</span>
                  <span className="cd-value">{caseData.title}</span>
                </div>
                <div className="cd-field">
                  <span className="cd-label">Number</span>
                  <span className="cd-value">
                    {String(caseData.number || id).padStart(2, "0")}
                  </span>
                </div>
                <div className="cd-field">
                  <span className="cd-label">Status</span>
                  <span className="cd-value">{caseData.status}</span>
                </div>
                <div className="cd-field">
                  <span className="cd-label">Account</span>
                  <span className="cd-value">{caseData.account_name || "None"}</span>
                </div>
                <div className="cd-field">
                  <span className="cd-label">Priority</span>
                  <span className="cd-value">{caseData.priority}</span>
                </div>
                <div className="cd-field">
                  <span className="cd-label">Attachments</span>
                  <span className="cd-value">None</span>
                </div>
                <div className="cd-field">
                  <span className="cd-label">Type</span>
                  <span className="cd-value">{caseData.type || "—"}</span>
                </div>
              </div>

              {/* Description */}
              <div className="cd-description-box">
                <span className="cd-description-label">Description</span>
                <p>{caseData.description || "No description provided."}</p>
              </div>
            </div>

            {/* Stream card */}
            <div className="cd-card">
              <div className="cd-card-title">Stream</div>
              <input
                className="cd-comment-input"
                placeholder="Write your comment here…"
              />
            </div>

          </div>

          {/* ── RIGHT ── */}
          <div className="cd-right">

            {/* Assigned user */}
            <div className="cd-card">
              <div className="cd-card-title">Assigned User</div>
              <div className="cd-assigned-row">
                <div className="cd-assigned-avatar">{initials}</div>
                <span className="cd-assigned-name">{caseData.assigned_user}</span>
              </div>
              <div className="cd-meta-row">
                <span className="cd-meta-label">Teams</span>
                <span className="cd-meta-value cd-empty-section">None</span>
              </div>
              <div className="cd-meta-row">
                <span className="cd-meta-label">Created</span>
                <span className="cd-meta-value">
                  {caseData.created_at
                    ? new Date(caseData.created_at).toLocaleString(undefined, {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </span>
              </div>
              <div className="cd-meta-row">
                <span className="cd-meta-label">Followers</span>
                <span className="cd-meta-value" style={{ fontStyle: "italic" }}>
                  {caseData.assigned_user}
                </span>
              </div>
            </div>

            {/* Activities */}
            <div className="cd-card">
              <div className="cd-card-title">Activities</div>
              <span className="cd-empty-section">No Data</span>
            </div>

            {/* History */}
            <div className="cd-card">
              <div className="cd-card-title">History</div>
              <span className="cd-empty-section">No Data</span>
            </div>

          </div>
        </div>
      </div>

      {showEditModal && (
        <AddCaseModal
          isOpen={showEditModal}
          title="Edit Case"
          form={editForm}
          saving={saving}
          onChange={handleEditChange}
          onSave={handleEditSave}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  );
};

export default CaseDetail;