import React, { useState } from 'react';
import { X } from 'lucide-react';
import '../../styles/leave-details.css'; 

const LeaveEditModal = ({ leave, onClose, onSave }) => {
  const [status, setStatus] = useState(leave?.status || 'Pending');
  const [type, setType] = useState(leave?.type || 'Casual');

  if (!leave) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(leave.id, { status, type });
  };

  return (
    <div className="ld-overlay" onClick={onClose}>
      <div className="ld-modal" onClick={e => e.stopPropagation()}>
        <div className="ld-header">
          <h3>Edit Leave</h3>
          <button className="ld-close-btn" onClick={onClose}><X size={20} /></button>
        </div>
        
        <form className="ld-body" onSubmit={handleSubmit}>
          <div className="ld-form-group">
            <label>Leave Type</label>
            <select value={type} onChange={e => setType(e.target.value)} className="ld-input">
              <option value="Casual">Casual</option>
              <option value="Sick">Sick</option>
              <option value="Earned">Earned</option>
            </select>
          </div>
          
          <div className="ld-form-group">
            <label>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className="ld-input">
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div className="ld-actions">
            <button type="button" className="ld-btn outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="ld-btn primary">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LeaveEditModal;