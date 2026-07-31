import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, Search, X } from "lucide-react";
import {
  createDesignation,
  deleteDesignation,
  getDesignation,
  getDesignations,
  updateDesignation,
} from "../api/designations";
import { getCurrentUser } from "../api/employees";
import "../styles/designations.css";

const ADMIN_ROLES = ["admin", "hr", "superadmin"];

// Coral loading spinner (matches the rest of the CRM)
const PageLoader = ({ name }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "50px" }}>
    <div
      style={{
        width: "40px",
        height: "40px",
        border: "4px solid #f3f3f3",
        borderTop: "4px solid #c0392b",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
      }}
    ></div>
    <p style={{ marginTop: "12px", fontSize: "14px", fontWeight: "600", color: "#6b7280" }}>
      Loading {name}...
    </p>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

const emptyForm = { name: "", parent_designation: "", status: "Active" };

const Designations = () => {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  const [currentUser, setCurrentUser] = useState(null);
  const [userLoading, setUserLoading] = useState(true);

  // Who's logged in — determines whether Add/Edit/Delete are shown at all.
  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await getCurrentUser();
        setCurrentUser(res.data?.user || res.data);
      } catch (err) {
        console.error("Failed to fetch current user:", err);
      } finally {
        setUserLoading(false);
      }
    };
    fetchMe();
  }, []);

  const isAdmin = currentUser && ADMIN_ROLES.includes(String(currentUser.role).toLowerCase());

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getDesignations({ q: search });
      setItems(data || []);
    } catch (err) {
      setMessage("Failed to load designations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openAdd = () => {
    if (!isAdmin) return; // guard even though the button is hidden for non-admins
    setEditingId(null);
    setForm(emptyForm);
    setShowDrawer(true);
  };

  const openEdit = async (id) => {
    if (!isAdmin) return;
    try {
      const d = await getDesignation(id);
      setEditingId(id);
      setForm({
        name: d.name || "",
        parent_designation: d.parent_designation || "",
        status: d.status || "Active",
      });
      setShowDrawer(true);
    } catch (e) {
      setMessage("Unable to open record");
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm("Delete this designation?")) return;
    try {
      await deleteDesignation(id);
      loadData();
    } catch (e) {
      setMessage("Failed to delete");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    try {
      if (editingId) await updateDesignation(editingId, form);
      else await createDesignation(form);
      setShowDrawer(false);
      loadData();
    } catch (e) {
      setMessage("Failed to save");
    }
  };

  const goToDetails = (id) => {
    if (!isAdmin) return; // Prevent employees from navigating to details even via code/direct trigger
    navigate(`/hr/designations/${id}`);
  };

  return (
    <div className="dh-container">
      <div className="dh-header">
        <div>
          <h2>Designation</h2>
          <p className="dh-subtitle">Home • HR • Designation</p>
        </div>
        <div className="dh-actions">
          <div className="dh-search-wrap">
            <Search size={15} className="dh-search-icon" />
            <input
              className="dh-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search designations..."
            />
          </div>
          {isAdmin && (
            <button className="dh-btn-primary" onClick={openAdd}>
              <Plus size={15} /> Add Designation
            </button>
          )}
        </div>
      </div>

      {message && <div className="dh-message">{message}</div>}

      {loading || userLoading ? (
        <PageLoader name="Designations" />
      ) : (
        <div className="dh-table-card">
          <div className="dh-row header">
            <span>Name</span>
            <span>Parent</span>
            <span>Status</span>
            <span>Action</span>
          </div>

          {items.length === 0 ? (
            <div className="dh-empty">No designations found.</div>
          ) : (
            items.map((item) => (
              <div className="dh-row" key={item.id}>
                {isAdmin ? (
                  <button className="dh-name-link" onClick={() => goToDetails(item.id)}>
                    {item.name}
                  </button>
                ) : (
                  <span className="dh-name-plain">{item.name}</span>
                )}
                <span className="dh-parent">{item.parent_designation || "-"}</span>
                <span
                  className={`dh-badge ${
                    item.status === "Active" ? "dh-badge-active" : "dh-badge-inactive"
                  }`}
                >
                  {item.status}
                </span>
                <div className="dh-row-actions">
                  {isAdmin ? (
                    <>
                      <button className="dh-icon-btn" onClick={() => openEdit(item.id)}>
                        <Pencil size={14} />
                      </button>
                      <button className="dh-icon-btn" onClick={() => handleDelete(item.id)}>
                        <Trash2 size={14} />
                      </button>
                    </>
                  ) : (
                    <span style={{ color: "#cbd5e1", fontSize: "12px" }}>View only</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Drawer only ever opens for admin/hr — regular employees never see this */}
      {showDrawer && isAdmin && (
        <>
          <div className="dh-drawer-backdrop" onClick={() => setShowDrawer(false)} />
          <div className="dh-drawer">
            <div className="dh-drawer-header">
              <div>
                <span className="dh-drawer-kicker">
                  {editingId ? "Edit" : "New"}
                </span>
                <h3>{editingId ? "Edit Designation" : "Add Designation"}</h3>
              </div>
              <button className="dh-icon-btn" onClick={() => setShowDrawer(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div className="dh-drawer-body">
                <div className="dh-field">
                  <label>Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Operations Manager"
                    required
                  />
                </div>
                <div className="dh-field">
                  <label>Parent Designation</label>
                  <input
                    value={form.parent_designation}
                    onChange={(e) => setForm({ ...form, parent_designation: e.target.value })}
                    placeholder="e.g. Staff Member"
                  />
                </div>
                <div className="dh-field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="dh-drawer-footer">
                <button
                  type="button"
                  className="dh-btn-outline"
                  onClick={() => setShowDrawer(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="dh-btn-primary">
                  Save
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
};

export default Designations;