import React, { useState } from 'react';
import axios from 'axios';
import '../../styles/holidays.css';

const AddHolidayModal = ({ isOpen, onClose, onSuccess }) => {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/holidays',
        { name, date },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setName('');
      setDate('');
      onSuccess();
    } catch (error) {
      alert("Failed to add holiday.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">

        <div className="modal-header">
          <h3>Add New Holiday</h3>
          <button onClick={onClose} className="close-btn">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label>Holiday Name <span style={{ color: '#c0392b' }}>*</span></label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Diwali, Christmas"
            />
          </div>

          <div className="form-group">
            <label>Holiday Date <span style={{ color: '#c0392b' }}>*</span></label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-cancel">Cancel</button>
            <button type="submit" disabled={loading} className="btn-submit">
              {loading ? 'Saving...' : 'Save Holiday'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddHolidayModal;