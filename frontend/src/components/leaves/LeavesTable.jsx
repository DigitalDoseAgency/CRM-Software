import React, { useState, useEffect, useRef } from 'react';
import { MoreVertical, Eye, Check, X, Edit2, Trash2 } from 'lucide-react';

const LeavesTable = ({ data, canManage, onView, onEdit, onApprove, onReject, onDelete }) => {
  const [activeMenuId, setActiveMenuId] = useState(null);
  const tableRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (tableRef.current && !tableRef.current.contains(event.target)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDateWithDay = (dateStr) => {
    if (!dateStr) return '--';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const dateObj = new Date(`${parts[2]}-${parts[1]}-${parts[0]}T12:00:00`);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
    return `${dateStr} (${dayName})`;
  };

  // Helper to extract initials (e.g., "Russ Lynch" -> "RL")
  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
  };

  if (!data || data.length === 0) {
    return <div className="empty-state">No leaves found.</div>;
  }

  return (
    <div className="leave-table-card" ref={tableRef}>
      <div className="table-responsive-wrap">
        <table className="leave-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Leave Date</th>
              <th>Duration</th>
              <th>Leave Status</th>
              <th>Leave Type</th>
              <th>Paid</th>
              {/* Only admin/HR can manage leaves, so only they get this column at all */}
              {canManage && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((leave, idx) => {
              const statusLower = (leave.status || '').toLowerCase();
              return (
                <tr key={leave.id || idx}>
                  {/* 🌟 CHANGED: Employee Info now ALWAYS uses initials */}
                  <td>
                    <div className="leave-emp-cell">
                      <div className="leave-avatar-fallback">
                        {getInitials(leave.name)}
                      </div>
                      <div>
                        <div className="leave-emp-name">{leave.name}</div>
                        <div className="leave-emp-role">{leave.role || 'Employee'}</div>
                      </div>
                    </div>
                  </td>

                  {/* Leave Date */}
                  <td style={{ color: '#475569', fontWeight: 500 }}>
                    {formatDateWithDay(leave.date)}
                  </td>

                  {/* Duration */}
                  <td style={{ color: '#475569' }}>{leave.duration}</td>

                  {/* Leave Status */}
                  <td>
                    <div className={`leave-status-indicator ${statusLower}`}>
                      <span className="dot"></span>
                      {leave.status || 'Pending'}
                    </div>
                  </td>

                  {/* Leave Type Badge */}
                  <td>
                    <span className="leave-badge type-badge">{leave.type || 'Casual'}</span>
                  </td>

                  {/* Paid Badge */}
                  <td>
                    {leave.paid ? (
                       <span className="leave-badge paid-badge">Paid</span>
                    ) : (
                       <span className="leave-badge unpaid-badge">Unpaid</span>
                    )}
                  </td>

                  {/* Action Dropdown - admin/HR only */}
                  {canManage && (
                    <td style={{ position: 'relative' }}>
                      <button 
                        className="leave-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(activeMenuId === leave.id ? null : leave.id);
                        }}
                      >
                        <MoreVertical size={18} />
                      </button>
                      
                      {activeMenuId === leave.id && (
                        <div className="leave-action-menu">
                          <div className="la-item" onClick={() => { onView(leave); setActiveMenuId(null); }}>
                            <Eye size={16} /> View
                          </div>
                          <div className="la-item approve" onClick={() => { onApprove(leave.id); setActiveMenuId(null); }}>
                            <Check size={16} /> Approve
                          </div>
                          <div className="la-item reject" onClick={() => { onReject(leave.id); setActiveMenuId(null); }}>
                            <X size={16} /> Reject
                          </div>
                          <div className="la-item edit" onClick={() => { onEdit(leave); setActiveMenuId(null); }}>
                            <Edit2 size={16} /> Edit
                          </div>
                          <div className="la-item delete" onClick={() => { onDelete(leave.id); setActiveMenuId(null); }}>
                            <Trash2 size={16} /> Delete
                          </div>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LeavesTable;