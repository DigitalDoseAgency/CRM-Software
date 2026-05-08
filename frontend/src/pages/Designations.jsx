import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, Filter, List, Share2, Pencil, Trash2, Maximize2 } from "lucide-react";
import {
createDesignation,
deleteDesignation,
getDesignation,
getDesignations,
updateDesignation,
}  from "../api/designations";
import '../styles/designations.css';

const emptyForm = {
  name: "",
  parent_id: "",
  description: "",
  is_active: true,
};

const Designations = () => {
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  const loadData = async (currentView = view, q = search) => {
    setLoading(true);
    try {
      const res = await getDesignations({ q, view: currentView });
      if (currentView === "tree") setTree(res.data || []);
      else setItems(res.data || []);
    } catch (err) {
      setMessage(err?.response?.data?.message || "Failed to load designations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [view]);

  useEffect(() => {
    const t = setTimeout(() => loadData(view, search), 300);
    return () => clearTimeout(t);
  }, [search]);
   const flatOptions = useMemo(() => items, [items]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = async (id) => {
    try {
      const res = await getDesignation(id);
      const d = res.data;
      setEditingId(id);
      setForm({
        name: d.name || "",
        parent_id: d.parent_id || "",
         description: d.description || "",
        is_active: !!d.is_active,
      });
      setShowModal(true);
    } catch (e) {
      setMessage(e?.response?.data?.message || "Unable to open record");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage("");

    const payload = {
      ...form,
      parent_id: form.parent_id ? Number(form.parent_id) : null,
      is_active: Boolean(form.is_active),
    };
    try {
      if (editingId) {
        await updateDesignation(editingId, payload);
        setMessage("Designation updated successfully");
      } else {
        await createDesignation(payload);
        setMessage("Designation created successfully");
      }
      setShowModal(false);
      resetForm();
      loadData(view, search);
    } catch (e) {
      setMessage(e?.response?.data?.message || "Failed to save designation");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this designation?")) return;
    try {
      await deleteDesignation(id);
      setMessage("Designation deleted successfully");
      loadData(view, search);
    } catch (e) {
      setMessage(e?.response?.data?.message || "Failed to delete designation");
    }
  };

  const renderTree = (nodes, level = 0) => {
    return nodes.map((node) => (
      <div key={node.id} className="dh-tree-node" style={{ marginLeft: level * 24 }}>
        <div className="dh-tree-card">
          <div>
            <div className="dh-tree-name">{node.name}</div>
            <div className="dh-tree-meta">
              {node.parent_name ? `Reports to ${node.parent_name}` : "Top level"}
            </div>
          </div>
          <div className="dh-tree-actions">
            <button onClick={() => openEdit(node.id)}><Pencil size={14} /></button>
            <button onClick={() => handleDelete(node.id)}><Trash2 size={14} /></button>
          </div>
        </div>
        {node.children?.length > 0 && (
          <div className="dh-tree-children">{renderTree(node.children, level + 1)}</div>
        )}
      </div>
    ));
  };

  return (
    <div className="dh-page">
      <div className="dh-header">
        <div>
          <h1>Designation</h1>
          <div className="dh-breadcrumb">Home • Designation • Designation Hierarchy</div>
        </div>
      </div>

      <div className="dh-toolbar">
        <div className="dh-searchBox">
          <Search size={18} className="dh-searchIcon" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={view === "tree" ? "Type atleast 3 characters" : "Start typing to search"}
          />
        </div>
        <button className="dh-filterBtn"><Filter size={16} /> Filters</button>
      </div>

      <div className="dh-actionsRow">
        <button className="dh-primaryBtn" onClick={openCreate}>
          <Plus size={18} /> Add Designation
        </button>

        <div className="dh-toggleGroup">
          <button className={view === "list" ? "active" : ""} onClick={() => setView("list")}>
            <List size={16} />
          </button>
           <button className={view === "tree" ? "active" : ""} onClick={() => setView("tree")}>
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {message && <div className="dh-message">{message}</div>}

      {view === "list" ? (
        <div className="dh-tableCard">
          <table className="dh-table">
            <thead>
              <tr>
                <th><input type="checkbox" /></th>
                <th>Name</th>
                <th>Parent Designation</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
              </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="dh-empty">Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="5" className="dh-empty">No designations found</td></tr>
              ) : items.map((item) => (
                <tr key={item.id}>
                  <td><input type="checkbox" /></td>
                  <td className="dh-strong">{item.name}</td>
                  <td>{item.parent_name || "-"}</td>
                  <td>
                    <span className={item.is_active ? "dh-pill active" : "dh-pill inactive"}>
                      {item.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="dh-rowActions">
                      <button onClick={() => openEdit(item.id)}>View</button>
                      <button onClick={() => openEdit(item.id)}><Pencil size={14} /></button>
                      <button onClick={() => handleDelete(item.id)}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="dh-grid">
          <div className="dh-panel">
            <h2>Drag & drop to restructure</h2>
            <div className="dh-treeList">
              {loading ? <div className="dh-empty">Loading...</div> : renderTree(tree)}
            </div>
            <div className="dh-newHierarchy">New Hierarchy</div>
          </div>

          <div className="dh-panel dh-hierarchyPanel">
            <div className="dh-panelHead">
              <h2>Hierarchy View</h2>
              <button className="dh-iconBtn"><Maximize2 size={16} /></button>
            </div>
            <div className="dh-hierarchyCanvas">
              {tree.length === 0 ? (
                <div className="dh-empty">No hierarchy to display</div>
              ) : (
                renderTree(tree)
              )}
            </div>
          </div>
        </div>
      )}
       {showModal && (
        <div className="dh-modalOverlay" onClick={() => setShowModal(false)}>
          <div className="dh-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dh-modalHeader">
              <h3>{editingId ? "Edit Designation" : "Add Designation"}</h3>
              <button onClick={() => setShowModal(false)}>×</button>
            </div>

            <form onSubmit={handleSave} className="dh-form">
              <label>
                Name
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </label>

              <label>
                Parent Designation
                <select value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })}>
                  <option value="">None</option>
                  {flatOptions.filter((x) => x.id !== editingId).map((x) => (
                    <option key={x.id} value={x.id}>{x.name}</option>
                  ))}
                  </select>
              </label>

              <label>
                Description
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} />
              </label>

              <label className="dh-checkbox">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                Active
              </label>

              <div className="dh-modalFooter">
                <button type="button" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit">{editingId ? "Update" : "Save"}</button>
              </div>
               </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Designations;