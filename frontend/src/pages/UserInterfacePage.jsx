import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ChevronRight, Check, X, GripVertical, Plus } from "lucide-react";
import { NAV_REGISTRY, QUICK_CREATE_REGISTRY } from "../config/navConfig";

const API = "http://127.0.0.1:5000/api";

const authHeaders = () => ({
  headers: { Authorization: "Bearer " + localStorage.getItem("token") },
});

const TABS = ["General", "Navbar"];

const Spinner = ({ size = 28 }) => (
  <div
    style={{
      width: size, height: size, borderRadius: "50%",
      border: "3px solid var(--divider)", borderTopColor: "#c0392b",
      animation: "spin 0.7s linear infinite",
    }}
  />
);

// Generic drag-to-reorder list. onReorder(fromIndex, toIndex).
const DraggableList = ({ items, keyFn, onReorder, renderItem, emptyLabel }) => {
  const dragIndex = useRef(null);
  const [overIndex, setOverIndex] = useState(null);

  if (!items.length) {
    return <p style={{ fontSize: 12.5, color: "var(--text-secondary)", padding: "10px 0" }}>{emptyLabel}</p>;
  }

  return (
    <div>
      {items.map((item, i) => (
        <div
          key={keyFn(item, i)}
          draggable
          onDragStart={() => { dragIndex.current = i; }}
          onDragOver={(e) => { e.preventDefault(); setOverIndex(i); }}
          onDragLeave={() => setOverIndex((v) => (v === i ? null : v))}
          onDrop={() => {
            if (dragIndex.current !== null && dragIndex.current !== i) onReorder(dragIndex.current, i);
            dragIndex.current = null;
            setOverIndex(null);
          }}
          onDragEnd={() => { dragIndex.current = null; setOverIndex(null); }}
          style={{ ...dragRowStyle, ...(overIndex === i ? dragRowOverStyle : {}) }}
        >
          <GripVertical size={14} style={{ color: "var(--text-secondary)", cursor: "grab", flexShrink: 0 }} />
          {renderItem(item, i)}
        </div>
      ))}
    </div>
  );
};

const UserInterfacePage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("General");

  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const parseSettings = (data) => ({
    ...data,
    nav_tab_list: safeParse(data.nav_tab_list, []),
    quick_create_list: safeParse(data.quick_create_list, []),
  });

  useEffect(() => {
    axios.get(`${API}/admin/app-settings`, authHeaders())
      .then((res) => { const parsed = parseSettings(res.data); setSaved(parsed); setDraft(parsed); })
      .catch(() => setLoadError(true));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isDirty = saved && draft && JSON.stringify(saved) !== JSON.stringify(draft);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...draft,
        nav_tab_list: JSON.stringify(draft.nav_tab_list),
        quick_create_list: JSON.stringify(draft.quick_create_list),
      };
      const res = await axios.put(`${API}/admin/app-settings`, payload, authHeaders());
      const parsed = parseSettings(res.data);
      setSaved(parsed);
      setDraft(parsed);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
    } catch (err) {
      // keep draft intact so nothing is lost
    }
    setSaving(false);
  };

  const handleCancel = () => setDraft(saved);
  const set = (key, value) => setDraft({ ...draft, [key]: value });

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set("logo_url", reader.result);
    reader.readAsDataURL(file);
  };

  // ---- Navbar tab list helpers ----
  const reorderNav = (from, to) => set("nav_tab_list", reorder(draft.nav_tab_list, from, to));
  const removeNavEntry = (index) => set("nav_tab_list", draft.nav_tab_list.filter((_, i) => i !== index));
  const addNavLink = (id) => { if (!id) return; set("nav_tab_list", [...draft.nav_tab_list, { id, type: "link" }]); };
  const addNavGroup = () => {
    const label = window.prompt("Group label (e.g. Marketing)");
    if (!label) return;
    set("nav_tab_list", [...draft.nav_tab_list, { id: `grp-${Date.now()}`, type: "group", label }]);
  };
  const usedNavIds = new Set(draft?.nav_tab_list.filter((e) => e.type === "link").map((e) => e.id));
  const availableNavIds = Object.keys(NAV_REGISTRY).filter((id) => !usedNavIds.has(id));

  // ---- Quick create list helpers ----
  const reorderQC = (from, to) => set("quick_create_list", reorder(draft.quick_create_list, from, to));
  const removeQC = (index) => set("quick_create_list", draft.quick_create_list.filter((_, i) => i !== index));
  const addQC = (id) => { if (!id) return; set("quick_create_list", [...draft.quick_create_list, id]); };
  const availableQCIds = Object.keys(QUICK_CREATE_REGISTRY).filter((id) => !draft?.quick_create_list.includes(id));

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", padding: "4px 4px 32px" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, marginBottom: 14 }}>
        <span onClick={() => navigate("/administration")} style={{ color: "#c0392b", fontWeight: 700, cursor: "pointer" }}>
          Administration
        </span>
        <ChevronRight size={14} style={{ color: "var(--text-secondary)" }} />
        <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>User Interface</span>
      </div>

      {/* Header with Save/Cancel */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <h2 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
          User Interface
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {savedFlash && (
            <span style={{ fontSize: 12.5, color: "#10b981", display: "flex", alignItems: "center", fontWeight: 600 }}>
              <Check size={14} style={{ marginRight: 4 }} /> Saved
            </span>
          )}
          <button onClick={handleSave} disabled={!isDirty || saving} style={{ ...saveBtn, opacity: isDirty ? 1 : 0.5, cursor: isDirty ? "pointer" : "default" }}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button onClick={handleCancel} disabled={!isDirty} style={{ ...cancelBtn, opacity: isDirty ? 1 : 0.5, cursor: isDirty ? "pointer" : "default" }}>
            Cancel
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 28, borderBottom: "1.5px solid var(--card-border)", marginBottom: 20 }}>
        {TABS.map((tab) => (
          <div
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              paddingBottom: 10, cursor: "pointer", fontSize: 13.5, fontWeight: 700,
              color: activeTab === tab ? "#c0392b" : "var(--text-secondary)",
              borderBottom: activeTab === tab ? "2.5px solid #c0392b" : "2.5px solid transparent",
            }}
          >
            {tab}
          </div>
        ))}
      </div>

      <div style={cardStyle}>
        {!draft && !loadError && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "50px 0", gap: 12 }}>
            <Spinner />
            <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Loading settings...</span>
          </div>
        )}

        {loadError && !draft && (
          <p style={{ fontSize: 13, color: "#c0392b" }}>Couldn't load settings. Check that the backend is running and try refreshing.</p>
        )}

        {/* ---------------- GENERAL ---------------- */}
        {draft && activeTab === "General" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <FieldRow label="Company Logo" hint="Shown in the sidebar in place of the default mark.">
                <label style={logoUploadStyle}>
                  {draft.logo_url ? (
                    <img src={draft.logo_url} alt="logo" style={{ width: 32, height: 32, borderRadius: 8, objectFit: "cover" }} />
                  ) : (
                    <Plus size={16} style={{ color: "var(--text-secondary)" }} />
                  )}
                  <input type="file" accept="image/*" onChange={handleLogoChange} style={{ display: "none" }} />
                </label>
              </FieldRow>
              <FieldRow label="Application Name" hint="Shown in the sidebar header.">
                <input style={inputStyle} value={draft.application_name || ""} onChange={(e) => set("application_name", e.target.value)} />
              </FieldRow>
              <FieldRow label="Records Per Page" hint="Default page size on list views.">
                <input style={inputStyle} type="number" min="1" value={draft.records_per_page || ""} onChange={(e) => set("records_per_page", e.target.value)} />
              </FieldRow>
              <FieldRow label="Records Per Page (Select)" hint="Page size inside record-picker dropdowns.">
                <input style={inputStyle} type="number" min="1" value={draft.records_per_page_select || ""} onChange={(e) => set("records_per_page_select", e.target.value)} />
              </FieldRow>
              <FieldRow label="Records Per Page (Small)" hint="Page size for compact related-list panels.">
                <input style={inputStyle} type="number" min="1" value={draft.records_per_page_small || ""} onChange={(e) => set("records_per_page_small", e.target.value)} />
              </FieldRow>
              <FieldRow label="Records Per Page (Kanban)" hint="Cards per column on kanban boards.">
                <input style={inputStyle} type="number" min="1" value={draft.records_per_page_kanban || ""} onChange={(e) => set("records_per_page_kanban", e.target.value)} />
              </FieldRow>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-primary)", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={draft.display_total_count === "true"}
                onChange={(e) => set("display_total_count", e.target.checked ? "true" : "false")}
              />
              Display Total Count (on List View)
            </label>
          </div>
        )}

        {/* ---------------- NAVBAR ---------------- */}
        {draft && activeTab === "Navbar" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            <div>
              <p style={sectionSubLabel}>Tab List</p>
              <div style={{ marginTop: 10 }}>
                <DraggableList
                  items={draft.nav_tab_list}
                  keyFn={(entry, i) => `${entry.id}-${i}`}
                  onReorder={reorderNav}
                  emptyLabel="No tabs configured — add one below."
                  renderItem={(entry, i) => (
                    <>
                      <span style={{ flex: 1, fontSize: 13, fontWeight: entry.type === "group" ? 700 : 500, fontStyle: entry.type === "group" ? "italic" : "normal", color: "var(--text-primary)" }}>
                        {entry.type === "group" ? entry.label : (NAV_REGISTRY[entry.id]?.label || entry.id)}
                      </span>
                      <button onClick={() => removeNavEntry(i)} style={xBtnStyle}><X size={14} /></button>
                    </>
                  )}
                />
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <select style={selectStyle} value="" onChange={(e) => addNavLink(e.target.value)}>
                  <option value="">Add page…</option>
                  {availableNavIds.map((id) => <option key={id} value={id}>{NAV_REGISTRY[id].label}</option>)}
                </select>
                <button onClick={addNavGroup} style={addBtn}>+ Group</button>
              </div>
            </div>

            <div>
              <p style={sectionSubLabel}>Quick Create List</p>
              <div style={{ marginTop: 10 }}>
                <DraggableList
                  items={draft.quick_create_list}
                  keyFn={(id, i) => `${id}-${i}`}
                  onReorder={reorderQC}
                  emptyLabel="No quick-create items — add one below."
                  renderItem={(id, i) => (
                    <>
                      <span style={{ flex: 1, fontSize: 13, color: "var(--text-primary)" }}>{QUICK_CREATE_REGISTRY[id]?.label || id}</span>
                      <button onClick={() => removeQC(i)} style={xBtnStyle}><X size={14} /></button>
                    </>
                  )}
                />
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <select style={selectStyle} value="" onChange={(e) => addQC(e.target.value)}>
                  <option value="">Add item…</option>
                  {availableQCIds.map((id) => <option key={id} value={id}>{QUICK_CREATE_REGISTRY[id].label}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function safeParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}
function reorder(list, from, to) {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

const FieldRow = ({ label, hint, children }) => (
  <div>
    <label style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-tertiary)", display: "block", marginBottom: 5 }}>{label}</label>
    {children}
    {hint && <p style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 5 }}>{hint}</p>}
  </div>
);

const sectionSubLabel = {
  fontSize: 11, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", color: "#c0392b", margin: 0,
};

const cardStyle = {
  background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: 14,
  padding: "24px", boxShadow: "0 2px 8px var(--shadow)", minHeight: 160,
};

const inputStyle = {
  width: "100%", padding: "9px 11px", borderRadius: 8, border: "1px solid var(--input-border)",
  fontSize: 13, fontFamily: "'Inter', sans-serif", color: "var(--text-primary)", outline: "none",
  background: "var(--input-bg)",
};

const selectStyle = { ...inputStyle, width: "auto", flex: 1 };

const logoUploadStyle = {
  width: 44, height: 44, borderRadius: 10, border: "1.5px dashed var(--input-border)",
  display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
  background: "var(--input-bg)",
};

const saveBtn = {
  fontSize: 13, fontWeight: 700, color: "#fff", background: "#c0392b",
  border: "none", borderRadius: 8, padding: "9px 20px",
};

const cancelBtn = {
  fontSize: 13, fontWeight: 700, color: "var(--text-tertiary)", background: "var(--hover-bg)",
  border: "1px solid var(--card-border)", borderRadius: 8, padding: "9px 20px",
};

const addBtn = {
  fontSize: 12.5, fontWeight: 700, color: "var(--text-tertiary)", background: "var(--hover-bg)",
  border: "1px solid var(--card-border)", borderRadius: 8, padding: "8px 14px", cursor: "pointer", whiteSpace: "nowrap",
};

const dragRowStyle = {
  display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", marginBottom: 6,
  borderRadius: 8, border: "1px solid var(--card-border)", background: "var(--card-bg)", cursor: "grab",
};

const dragRowOverStyle = { borderColor: "#c0392b", background: "var(--hover-bg)" };

const xBtnStyle = {
  width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center",
  border: "none", background: "transparent", color: "var(--text-secondary)", cursor: "pointer", borderRadius: 6, flexShrink: 0,
};

export default UserInterfacePage;