import React, { useState, useEffect } from 'react';
import { Award, Plus, X, Trash2, Pencil } from 'lucide-react';
import { getAppreciations, createAppreciation, updateAppreciation, deleteAppreciation } from '../api/appreciations';
import { getEmployees, getCurrentUser } from '../api/employees';
import '../styles/appreciation.css';

const ADMIN_ROLES = ['admin', 'hr', 'superadmin'];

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

// ─── VIEW MODAL (read-only, available to everyone) ───
const AppreciationModal = ({ data, onClose }) => {
  if (!data) return null;
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>Appreciation</h3>
          <button className="close-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <h4 style={{ marginBottom: '16px' }}>Appreciation Details</h4>
          <div className="info-grid">
            <div className="info-row"><span className="label">Award</span><span className="value">{data.award_name}</span></div>
            <div className="info-row"><span className="label">Award Date</span><span className="value">{data.date}</span></div>
            <div className="info-row"><span className="label">Summary</span><span className="value">--</span></div>
            <div className="info-row">
              <span className="label">Given To</span>
              <div className="user-info">
                <img src={data.avatar} alt="avatar" className="user-avatar" />
                <div><div className="user-name">{data.employee_name}</div><div className="user-role">{data.role}</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── ADD / EDIT MODAL (admin/hr only) ───
const emptyForm = { employee_id: '', employee_name: '', role: '', avatar: '', award_name: '', date: '' };

const AddEditAppreciationModal = ({ editingItem, employees, onClose, onSuccess }) => {
  const [form, setForm] = useState(
    editingItem
      ? {
          employee_id: editingItem.employee_id || '',
          employee_name: editingItem.employee_name || '',
          role: editingItem.role || '',
          avatar: editingItem.avatar || '',
          award_name: editingItem.award_name || '',
          date: editingItem.date || '',
        }
      : emptyForm
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleEmployeeChange = (e) => {
    const empId = e.target.value;
    const emp = employees.find((emp) => String(emp.id) === empId);
    setForm((f) => ({
      ...f,
      employee_id: empId,
      employee_name: emp ? (emp.fullname || emp.username) : '',
      role: emp ? (emp.role || '') : '',
      avatar: emp ? (emp.avatar || '') : '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingItem) {
        await updateAppreciation(editingItem.id, form);
      } else {
        await createAppreciation(form);
      }
      onSuccess();
    } catch (err) {
      setError('Failed to save appreciation.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>{editingItem ? 'Edit Appreciation' : 'Add Appreciation'}</h3>
          <button className="close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div style={{ color: '#b91c1c', fontSize: '13px', marginBottom: '12px' }}>{error}</div>}

          <div className="form-group">
            <label>Given To</label>
            <select value={form.employee_id} onChange={handleEmployeeChange} required>
              <option value="" disabled>Select an employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullname || emp.username}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Award Name</label>
            <input
              type="text"
              value={form.award_name}
              onChange={(e) => setForm({ ...form, award_name: e.target.value })}
              placeholder="e.g. Employee of the Month"
              required
            />
          </div>

          <div className="form-group">
            <label>Award Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="dh-primaryBtn" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AppreciationPage = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppreciation, setSelectedAppreciation] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [employees, setEmployees] = useState([]);

  const [currentUser, setCurrentUser] = useState(null);
  const [userLoading, setUserLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Who's logged in — determines whether Add/Edit/Delete show at all.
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

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getAppreciations();
      setData(res.data || []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  // Employee list is only needed for the admin/hr add/edit dropdown.
  useEffect(() => {
    if (!isAdmin) return;
    getEmployees()
      .then((res) => setEmployees(res.data || []))
      .catch((err) => console.error("Failed to fetch employees:", err));
  }, [isAdmin]);

  const toggleSelectAll = () => {
    if (selectedItems.length === filteredData.length) setSelectedItems([]);
    else setSelectedItems(filteredData.map(item => item.id));
  };

  const toggleSelectItem = (id) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const openAdd = () => {
    if (!isAdmin) return;
    setEditingItem(null);
    setShowFormModal(true);
  };

  const openEdit = (item) => {
    if (!isAdmin) return;
    setEditingItem(item);
    setShowFormModal(true);
  };

  const handleBulkDelete = async () => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete ${selectedItems.length} appreciation(s)?`)) return;
    try {
      await Promise.all(selectedItems.map((id) => deleteAppreciation(id)));
      setSelectedItems([]);
      fetchData();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  const filteredData = data.filter((item) => {
    const q = searchTerm.toLowerCase();
    return (
      (item.employee_name || '').toLowerCase().includes(q) ||
      (item.award_name || '').toLowerCase().includes(q) ||
      (item.role || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="dh-page">
      <div className="dh-header">
        <h1>Appreciation <span style={{ color: '#9ca3af', fontSize: '14px' }}>Home • Appreciation</span></h1>
      </div>

      <div className="dh-toolbar">
        <input
          type="text"
          placeholder="Start typing to search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div style={{ display: 'flex', gap: '10px' }}>
          {isAdmin && (
            <>
              {selectedItems.length > 0 && (
                <button className="dh-deleteBtn" onClick={handleBulkDelete}>
                  <Trash2 size={16} /> Delete ({selectedItems.length})
                </button>
              )}
              <button className="dh-primaryBtn" onClick={openAdd}>
                <Plus size={16} /> Add Appreciation
              </button>
            </>
          )}
        </div>
      </div>

      {loading || userLoading ? (
        <PageLoader name="Appreciations" />
      ) : (
        <>
          <table className="dh-table">
            <thead>
              <tr>
                {isAdmin && (
                  <th><input type="checkbox" checked={selectedItems.length === filteredData.length && filteredData.length > 0} onChange={toggleSelectAll} /></th>
                )}
                <th>Given To</th>
                <th>Award Name</th>
                <th>Given On</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                    No appreciations match your search.
                  </td>
                </tr>
              ) : filteredData.map((item) => (
                <tr key={item.id}>
                  {isAdmin && (
                    <td><input type="checkbox" checked={selectedItems.includes(item.id)} onChange={() => toggleSelectItem(item.id)} /></td>
                  )}
                  <td className="emp-info">
                    <img src={item.avatar} alt="avatar" className="emp-avatar" />
                    <div>
                      <div className="emp-name">{item.employee_name}</div>
                      <div className="emp-role">{item.role}</div>
                    </div>
                  </td>
                  <td><div className="award-cell"><Award size={16} /> {item.award_name}</div></td>
                  <td>{item.date}</td>
                  <td style={{ display: 'flex', gap: '8px' }}>
                    <button className="view-btn" onClick={() => setSelectedAppreciation(item)}>View</button>
                    {isAdmin && (
                      <button className="view-btn" onClick={() => openEdit(item)}><Pencil size={12} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pagination-footer">
            <div>Showing 1 to {filteredData.length} of {data.length} entries</div>
            <div className="pagination-controls">
              <button className="view-btn" disabled>Previous</button>
              <button className="view-btn" disabled>Next</button>
            </div>
          </div>
        </>
      )}
      
      {selectedAppreciation && (
        <AppreciationModal 
          data={selectedAppreciation} 
          onClose={() => setSelectedAppreciation(null)} 
        />
      )}

      {showFormModal && isAdmin && (
        <AddEditAppreciationModal
          editingItem={editingItem}
          employees={employees}
          onClose={() => setShowFormModal(false)}
          onSuccess={() => { setShowFormModal(false); fetchData(); }}
        />
      )}
    </div>
  );
};

export default AppreciationPage;