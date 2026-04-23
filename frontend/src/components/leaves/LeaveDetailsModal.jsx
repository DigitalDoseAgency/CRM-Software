import React from 'react';
import { X } from 'lucide-react';
import '../../styles/leave-details.css'; 

const LeaveDetailsModal = ({ leave, onClose }) => {
  if (!leave) return null;

  return (
    <div className="ld-overlay" onClick={onClose}>
      <div className="ld-modal" onClick={e => e.stopPropagation()}>
        <div className="ld-header">
          <h3>Leave Details</h3>
          <button className="ld-close-btn" onClick={onClose}><X size={20} /></button>
        </div>
        
        <div className="ld-body">
          <div className="ld-info-row">
            <span className="ld-label">Employee</span>
            <span className="ld-value">{leave.name}</span>
          </div>
          <div className="ld-info-row">
            <span className="ld-label">Date</span>
            <span className="ld-value">{leave.date}</span>
          </div>
          <div className="ld-info-row">
            <span className="ld-label">Type</span>
            <span className="ld-value">{leave.type}</span>
          </div>
          <div className="ld-info-row">
            <span className="ld-label">Status</span>
            <span className={`ld-status-badge ${(leave.status || '').toLowerCase()}`}>
              {leave.status}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaveDetailsModal;