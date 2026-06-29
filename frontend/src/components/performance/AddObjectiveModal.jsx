import React, { useState } from 'react';

const AddObjectiveModal = ({ isOpen, onClose, onSave }) => {
  const [form, setForm] = useState({ objective_name: '', owner_id: '', department: '', start_date: '', end_date: '' });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '400px', border: '1px solid #e5e7eb' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '20px', color: '#1f2937' }}>Add Objective</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input placeholder="Objective Name" className="dh-input" onChange={e => setForm({...form, objective_name: e.target.value})} required style={{ padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }} />
          <input placeholder="Owner ID" className="dh-input" onChange={e => setForm({...form, owner_id: e.target.value})} required style={{ padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }} />
          <input placeholder="Department" className="dh-input" onChange={e => setForm({...form, department: e.target.value})} required style={{ padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }} />
          <input type="date" onChange={e => setForm({...form, start_date: e.target.value})} required style={{ padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }} />
          <input type="date" onChange={e => setForm({...form, end_date: e.target.value})} required style={{ padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }} />
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button type="submit" className="dh-primaryBtn" style={{ flex: 1, padding: '8px', cursor: 'pointer' }}>Save</button>
            <button type="button" onClick={onClose} style={{ flex: 1, padding: '8px', cursor: 'pointer', background: '#f3f4f6', border: 'none' }}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default AddObjectiveModal;