import React, { useState, useEffect, useRef } from 'react';
import { MoreVertical, ChevronDown, Eye, Edit, Trash2 } from 'lucide-react';

/* ─── CUSTOM DROPDOWN COMPONENT (User Role) ─── */
const RoleDropdown = ({ currentRole, onRoleChange }) => {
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
              onClick={(e) => { e.stopPropagation(); onRoleChange(role); setIsOpen(false); }}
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
const EmpTable = ({ data, onRowClick }) => {
  const [activeMenuId, setActiveMenuId] = useState(null);
  
  //  --- PAGINATION STATES ---
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);

  useEffect(() => {
    const closeMenu = () => setActiveMenuId(null);
    document.addEventListener('click', closeMenu);
    return () => document.removeEventListener('click', closeMenu);
  }, []);

  // Reset to page 1 if data length changes
  useEffect(() => {
    setCurrentPage(1);
  }, [data.length, entriesPerPage]);

  if (data.length === 0) {
    return <div className="empty-state">No employees found.</div>;
  }

  //  --- PAGINATION MATH & SLICING ---
  const totalEntries = data.length;
  const totalPages = Math.ceil(totalEntries / entriesPerPage);
  const indexOfLastEntry = currentPage * entriesPerPage;
  const indexOfFirstEntry = indexOfLastEntry - entriesPerPage;
  
  // Slice the array for the current page
  const currentEntries = data.slice(indexOfFirstEntry, indexOfLastEntry);

  const getInitials = (name) => {
    if (!name || String(name).toLowerCase() === 'undefined' || String(name).toLowerCase() === 'null') return "??";
    const cleanName = String(name).trim();
    if (cleanName.length === 0) return "??";
    const parts = cleanName.split(/\s+/);
    if (parts.length > 1 && parts[1].toLowerCase() !== 'undefined') {
      return (parts[0][0] + parts[1][0]).toUpperCase().substring(0, 2);
    }
    return cleanName.substring(0, 2).toUpperCase();
  };

  const handleView = (emp) => onRowClick(emp);
  const handleEdit = (emp) => console.log("Edit:", emp.id);
  const handleDelete = (emp) => console.log("Delete:", emp.id);

  return (
    <div className="emp-table-card">
      <div className="table-responsive-wrap">
        <table className="emp-table">
          <thead>
            <tr>
              <th><input type="checkbox" /></th>
              <th>Sr. No ↕</th>
              <th>Name ↕</th>
              <th>Email ↕</th>
              <th>User Role</th>
              <th>Reporting To ↕</th>
              <th>Status ↕</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {/*  Map over currentEntries instead of data */}
            {currentEntries.map((emp, idx) => {
              const rawName = emp.name || emp.fullname;
              const empName = (!rawName || String(rawName).toLowerCase() === 'undefined') ? 'Unknown User' : rawName;
              const hasValidAvatar = emp.avatar && String(emp.avatar).toLowerCase() !== 'undefined' && String(emp.avatar).toLowerCase() !== 'null';

              return (
                <tr key={emp.id} onClick={() => onRowClick(emp)}>
                  <td onClick={(e) => e.stopPropagation()}><input type="checkbox" /></td>
                  {/*  Fixed Serial Number to account for pagination offset */}
                  <td style={{ color: '#64748b', fontWeight: '600' }}># {indexOfFirstEntry + idx + 1}</td>
                  <td>
                    <div className="emp-name-cell">
                      {hasValidAvatar ? (
                        <img src={emp.avatar} alt="avatar" className="emp-avatar" />
                      ) : (
                        <div className="emp-avatar-fallback">{getInitials(empName)}</div>
                      )}
                      <div>
                        <div className="emp-name-text">{empName}</div>
                        <div className="emp-role-text">{emp.role || emp.designation}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: '#334155' }}>{emp.email}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <RoleDropdown 
                      currentRole={emp.role || 'Employee'} 
                      onRoleChange={(newRole) => console.log(`Role updated to: ${newRole}`)} 
                    />
                  </td>
                  <td style={{ color: '#334155', fontWeight: 600 }}>{emp.reportingTo || '--'}</td>
                  <td>
                    <span className={`emp-status ${(emp.status || 'active').toLowerCase()}`}>
                      {emp.status || 'Active'}
                    </span>
                  </td>
                  
                  <td style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                    <button 
                      className="emp-action-btn"
                      onClick={(e) => {
                        e.stopPropagation(); 
                        setActiveMenuId(activeMenuId === emp.id ? null : emp.id);
                      }}
                    >
                      <MoreVertical size={16} />
                    </button>
                    {activeMenuId === emp.id && (
                      <div className="emp-action-dropdown">
                        <div className="emp-action-item" onClick={() => handleView(emp)}><Eye size={16} /> View</div>
                        <div className="emp-action-item" onClick={() => handleEdit(emp)}><Edit size={16} /> Edit</div>
                        <div className="emp-action-item delete-item" onClick={() => handleDelete(emp)}><Trash2 size={16} /> Delete</div>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/*  --- PAGINATION FOOTER --- */}
   <div className="emp-table-footer">
        
        {/* Left Side */}
        <div className="entries-control">
          Show 
          <select 
            value={entriesPerPage}
            onChange={(e) => setEntriesPerPage(Number(e.target.value))}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select> 
          entries
        </div>

        {/* Right Side */}
        <div className="pagination-wrapper">
          <span className="showing-text">
            Showing {totalEntries === 0 ? 0 : indexOfFirstEntry + 1} to {Math.min(indexOfLastEntry, totalEntries)} of {totalEntries} entries
          </span>
          
          <div className="page-buttons">
            <button 
              disabled={currentPage === 1 || totalEntries === 0}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            >
              Previous
            </button>
            <button 
              disabled={currentPage === totalPages || totalEntries === 0}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmpTable;