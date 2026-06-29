import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  createDesignation,
  deleteDesignation,
  getDesignation,
  getDesignations,
  updateDesignation,
} from "../api/designations";
import '../styles/designations.css';

// Integrated Coral Red Loader
const PageLoader = ({ name }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '50px' }}>
    <div style={{ 
      width: '40px', height: '40px', border: '4px solid #f3f3f3', 
      borderTop: '4px solid #c0392b', borderRadius: '50%', 
      animation: 'spin 1s linear infinite' 
    }}></div>
    <p style={{ marginTop: '12px', fontSize: '14px', fontWeight: '600', color: '#6b7280' }}>Loading {name}...</p>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

const emptyForm = { name: "", parent_designation: "", description: "", status: "Active" };

const Designations = () => {
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getDesignations({ q: search, view });
      setItems(data || []);
    } catch (err) {
      setMessage("Failed to load designations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [view, search]);

  const openEdit = async (id) => {
    try {
      const d = await getDesignation(id);
      setEditingId(id);
      setForm({ name: d.name, parent_designation: d.parent_designation, status: d.status });
      setShowModal(true);
    } catch (e) {
      setMessage("Unable to open record");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) await updateDesignation(editingId, form);
      else await createDesignation(form);
      setShowModal(false);
      loadData();
    } catch (e) { setMessage("Failed to save"); }
  };

  return (
    <div className="dh-page">
      <div className="dh-header">
        <h1>Designation</h1>
      </div>
      <div className="dh-toolbar">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." />
        <button className="dh-primaryBtn" onClick={() => { setEditingId(null); setForm(emptyForm); setShowModal(true); }}>
          <Plus /> Add Designation
        </button>
      </div>

      {message && <div className="dh-message">{message}</div>}

      {loading ? (
        <PageLoader name="Designations" />
      ) : (
        <table className="dh-table">
          <thead>
            <tr><th>Name</th><th>Parent</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.parent_designation || "-"}</td>
                <td>{item.status}</td>
                <td>
                  <button onClick={() => openEdit(item.id)}><Pencil size={14} /></button>
                  <button onClick={() => { if(window.confirm("Delete?")) deleteDesignation(item.id).then(loadData); }}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showModal && (
        <div className="dh-modalOverlay" onClick={() => setShowModal(false)}>
          <div className="dh-modal" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSave}>
              <input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} placeholder="Name" required />
              <input value={form.parent_designation} onChange={(e) => setForm({...form, parent_designation: e.target.value})} placeholder="Parent" />
              <button type="submit">Save</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default Designations;