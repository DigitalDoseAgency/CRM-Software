import React, { useState, useEffect, useRef } from 'react';
import { MoreVertical, Eye, Edit2, Trash2, ChevronDown } from 'lucide-react';
import axios from 'axios';

/* ─── CUSTOM DROPDOWN COMPONENT (User Role) ─── */
const RoleDropdown = ({ currentRole, empId, onRoleUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef();
  const roles = ["App Administrator", "Employee", "Manager"];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={`emp-role-dropdown ${isOpen ? 'open' : ''}`} ref={ref}>
      <div className="emp-role-trigger" onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}>
        <span>{currentRole || 'Employee'}</span>
        <ChevronDown size={14} style={{ color: '#64748b' }} />
      </div>
      {isOpen && (
        <div className="emp-role-menu">
          {roles.map(role => (
            <div
              key={role}
              className={`emp-role-option ${currentRole === role ? 'selected' : ''}`}
              onClick={(e) => { e.stopPropagation(); onRoleUpdate(empId, role); setIsOpen(false); }}
            >
              {role}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── MAIN TABLE COMPONENT ─── */
const EmpTable = ({ data, onRowClick, onDataChange }) => {
  // 🌟 FILTER LOGIC: Exclude 'client' roles from the render entirely
  const filteredData = data.filter(emp => (emp.role || '').toLowerCase() !== 'client');
  
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);

  useEffect(() => {
    const closeMenu = () => setActiveMenuId(null);
    document.addEventListener('click', closeMenu);
    return () => document.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => { setCurrentPage(1); }, [filteredData.length, entriesPerPage]);

  const handleRoleUpdate = async (empId, newRole) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`http://localhost:5000/api/users/${empId}`, { role: newRole }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (onDataChange) onDataChange();
    } catch (err) {
      console.error("Failed to update role", err);
    }
  };

  if (filteredData.length === 0) return <div className="empty-state">No users found.</div>;

  const totalEntries = filteredData.length;
  const totalPages = Math.ceil(totalEntries / entriesPerPage);
  const currentEntries = filteredData.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage);

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
  };

  return (
    <div className="emp-table-card">
      <div className="table-responsive-wrap">
        <table className="emp-table">
          <thead>
            <tr>
              <th><input type="checkbox" /></th>
              <th>Sr. No</th>
              <th>Name</th>
              <th>Email</th>
              <th>User Role</th>
              <th>Reporting To</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {currentEntries.map((emp, idx) => (
              <tr key={emp.id} onClick={() => onRowClick(emp)}>
                <td onClick={(e) => e.stopPropagation()}><input type="checkbox" /></td>
                <td style={{ color: '#64748b', fontWeight: '600' }}># {((currentPage - 1) * entriesPerPage) + idx + 1}</td>
                <td>
                  <div className="emp-name-cell">
                    <div className="emp-avatar-fallback">{getInitials(emp.fullname)}</div>
                    <div>
                      <div className="emp-name-text">{emp.fullname}</div>
                    </div>
                  </div>
                </td>
                <td style={{ color: '#334155' }}>{emp.email}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <RoleDropdown currentRole={emp.role} empId={emp.id} onRoleUpdate={handleRoleUpdate} />
                </td>
                <td style={{ color: '#334155', fontWeight: 600 }}>{emp.reportingTo || '--'}</td>
                <td>
                  <span className={`emp-status ${(emp.status || 'active').toLowerCase()}`}>
                    {emp.status || 'Active'}
                  </span>
                </td>
                <td style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                  <button className="emp-action-btn" onClick={() => setActiveMenuId(activeMenuId === emp.id ? null : emp.id)}>
                    <MoreVertical size={16} />
                  </button>
                  {activeMenuId === emp.id && (
                    <div className="emp-action-dropdown">
                      <div className="emp-action-item" onClick={() => { onRowClick(emp); setActiveMenuId(null); }}><Eye size={16} /> View</div>
                      <div className="emp-action-item"><Edit2 size={16} /> Edit</div>
                      <div className="emp-action-item delete-item"><Trash2 size={16} /> Delete</div>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="emp-table-footer">
        <div className="entries-control">
          Show <select value={entriesPerPage} onChange={(e) => setEntriesPerPage(Number(e.target.value))}>
            <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
          </select> entries
        </div>
        <div className="pagination-wrapper">
          <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>Previous</button>
          <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
};

export default EmpTable;