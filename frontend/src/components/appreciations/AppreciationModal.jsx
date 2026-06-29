import React from 'react';
import { X } from 'lucide-react';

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
          {/* We have deleted the detail-section div and the button that was inside it */}
          
          <div className="info-grid">
            <div className="info-row">
              <span className="label">Award</span>
              <span className="value">{data.award_name}</span>
            </div>
            <div className="info-row">
              <span className="label">Award Date</span>
              <span className="value">{data.date}</span>
            </div>
            <div className="info-row">
              <span className="label">Summary</span>
              <span className="value">--</span>
            </div>
            <div className="info-row">
              <span className="label">Given To</span>
              <div className="user-info">
                <img src={data.avatar} alt="avatar" className="user-avatar" />
                <div>
                  <div className="user-name">{data.employee_name}</div>
                  <div className="user-role">{data.role}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppreciationModal;