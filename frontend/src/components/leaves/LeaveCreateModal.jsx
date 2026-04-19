import React, { useState } from 'react';
import { X } from 'lucide-react';
import '../../styles/leave-details.css'; 

//  FIX: Added 'currentEmployee' as a prop
const LeaveCreateModal = ({ onClose, onSave, currentEmployee }) => {
  // Form States
  const [leaveType, setLeaveType] = useState('');
  const [status, setStatus] = useState('Pending'); // Status is Pending by default
  const [duration, setDuration] = useState('Full Day');
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');

  // Fallback in case name isn't formatted perfectly
  const empName = currentEmployee?.name || currentEmployee?.fullname || 'Current Employee';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!leaveType || !date || !reason) {
      alert("Please fill in all required fields.");
      return;
    }
    
    onSave({
      name: empName, 
      date,
      duration,
      type: leaveType,
      paid: true, 
      status, // Will always send "Pending"
      reason
    });
  };

  return (
    <div className="ld-overlay" onClick={onClose}>
      <div className="ld-modal wide-modal" style={{ overflow: 'visible' }} onClick={e => e.stopPropagation()}>
        
        <div className="ld-header">
          <h3>New Leave</h3>
          <button className="ld-close-btn" onClick={onClose}><X size={20} /></button>
        </div>
        
        <form className="ld-body" onSubmit={handleSubmit}>
          <h4 className="ld-section-title">Assign Leave</h4>

          <div className="ld-grid-3">
            
            {/*  FIX: Hardcoded to the current employee */}
            <div className="ld-form-group">
              <label>Member</label>
              <input 
                type="text" 
                className="ld-input" 
                value={empName} 
                disabled 
                style={{ background: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }}
              />
            </div>

            <div className="ld-form-group">
              <label>Leave Type <span className="text-red">*</span></label>
              <div className="ld-input-with-btn">
                <select value={leaveType} onChange={e => setLeaveType(e.target.value)} className="ld-input" required>
                  <option value="">--</option>
                  <option value="Casual">Casual</option>
                  <option value="Sick">Sick</option>
                </select>
                <button type="button" className="ld-btn-append">Add</button>
              </div>
            </div>

            {/*  FIX: Status hardcoded to Pending by default and locked */}
            <div className="ld-form-group">
              <label>Status</label>
              <select 
                value={status} 
                className="ld-input" 
                disabled
                style={{ background: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }}
              >
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="ld-grid-2">
            <div className="ld-form-group">
              <label>Select Duration</label>
              <div className="ld-radio-group">
                {['Full Day', 'Multiple', 'First Half', 'Second Half'].map(opt => (
                  <label key={opt} className="ld-radio-label">
                    <input 
                      type="radio" name="duration" value={opt} checked={duration === opt} onChange={e => setDuration(e.target.value)} 
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="ld-form-group">
              <label>Date <span className="text-red">*</span></label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="ld-input" required />
            </div>
          </div>

          <div className="ld-form-group mt-16">
            <label>Reason for absence <span className="text-red">*</span></label>
            <textarea className="ld-input" rows="4" placeholder="e.g. Feeling not well" value={reason} onChange={e => setReason(e.target.value)} required></textarea>
          </div>

          <div className="ld-actions mt-24">
            <button type="button" className="ld-btn outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="ld-btn primary" style={{ background: 'var(--red)' }}>Save</button>
          </div>
          
        </form>
      </div>
    </div>
  );
};

export default LeaveCreateModal;