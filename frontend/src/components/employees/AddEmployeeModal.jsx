import React, { useState } from 'react';
import axios from 'axios';
import { X } from 'lucide-react'; // Make sure lucide-react is installed

const AddEmployeeModal = ({ onClose, onEmployeeAdded }) => {
  // 1. Map state directly to your DB schema
  const [formData, setFormData] = useState({
    fullname: '',
    phone: '',
    email: '',
    role: 'Employee', // Default role
    username: '',
    password: ''
  });
  
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(''); // Clear errors when user types
  };

  const handleSubmit = async () => {
    // 2. Strict Frontend Validation
    if (!formData.fullname || !formData.phone || !formData.email || !formData.role || !formData.username || !formData.password) {
      return setError("All fields are required.");
    }
    if (formData.phone.length !== 10) {
      return setError("Phone number must be exactly 10 digits.");
    }

    try {
      setSaving(true);
      setError('');
      const token = localStorage.getItem("token");
      
      // 3. Send exact schema to backend
      await axios.post('http://localhost:5000/api/users', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      onEmployeeAdded(); 
      onClose();
    } catch (err) {
      console.error("Failed to add employee:", err);
      // Catch backend errors (like duplicate unique emails/usernames)
      setError(err.response?.data?.message || "Failed to add employee. Username or Email might already exist.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
        
        {/* HEADER */}
        <div className="modal-header">
          <h3 className="modal-title">Add New Employee</h3>
          <X size={20} style={{ cursor: 'pointer', color: 'var(--text-muted)' }} onClick={onClose} />
        </div>
        
        {/* BODY (2-Column Grid for 6 fields) */}
        <div className="modal-body">
          {error && (
            <div style={{ background: '#fef2f2', color: '#ef4444', padding: '10px', borderRadius: '6px', fontSize: '13px', fontWeight: '500', marginBottom: '16px' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            
            {/* Full Name */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>Full Name *</label>
              <input name="fullname" value={formData.fullname} onChange={handleChange} placeholder="e.g. Jane Doe" className="styled-input" />
            </div>

            {/* Email */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>Email Address *</label>
              <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="jane@company.com" className="styled-input" />
            </div>

            {/* Phone */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>Phone Number *</label>
              <input name="phone" type="tel" maxLength="10" value={formData.phone} onChange={handleChange} placeholder="1234567890" className="styled-input" />
            </div>

            {/* Role */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>User Role *</label>
              <select name="role" value={formData.role} onChange={handleChange} className="styled-select">
                <option value="employee">Employee</option>
                
                <option value="administrator">App Administrator</option>
              </select>
            </div>

            {/* Username */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>System Username *</label>
              <input name="username" value={formData.username} onChange={handleChange} placeholder="e.g. janedoe" className="styled-input" />
            </div>

            {/* Password */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>Temporary Password *</label>
              <input name="password" type="password" value={formData.password} onChange={handleChange} placeholder="••••••••" className="styled-input" />
            </div>

          </div>
        </div>
        
        {/* FOOTER */}
        <div className="modal-footer">
          <button className="modal-cancel-btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="modal-save-btn" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : "Save Employee"}
          </button>
        </div>

      </div>
    </div>
  );
};

export default AddEmployeeModal;