import React, { useState, useEffect } from 'react';
import { Award, Plus, X, Trash2 } from 'lucide-react';
import { getAppreciations } from '../api/appreciations';
import '../styles/appreciation.css';

const PageLoader = ({ name }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '50px' }}>
    <div style={{ 
      width: '40px', height: '40px', border: '4px solid #f3f3f3', 
      borderTop: '4px solid #c0392b', borderRadius: '50%', 
      animation: 'spin 1s linear infinite' 
    }}></div>
    <p style={{ marginTop: '12px', fontSize: '14px', fontWeight: '600', color: '#6b7280' }}>Loading {name}...</p>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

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
          <h4 style={{ marginBottom: '16px' }}>Appreciation Details</h4>
          <div className="info-grid">
            <div className="info-row"><span className="label">Award</span><span className="value">{data.award_name}</span></div>
            <div className="info-row"><span className="label">Award Date</span><span className="value">{data.date}</span></div>
            <div className="info-row"><span className="label">Summary</span><span className="value">--</span></div>
            <div className="info-row">
              <span className="label">Given To</span>
              <div className="user-info">
                <img src={data.avatar} alt="avatar" className="user-avatar" />
                <div><div className="user-name">{data.employee_name}</div><div className="user-role">{data.role}</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AppreciationPage = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppreciation, setSelectedAppreciation] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await getAppreciations();
        setData(res.data || []);
      } catch (err) { console.error(err); } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const toggleSelectAll = () => {
    if (selectedItems.length === data.length) setSelectedItems([]);
    else setSelectedItems(data.map(item => item.id));
  };

  const toggleSelectItem = (id) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  return (
    <div className="dh-page">
      <div className="dh-header">
        <h1>Appreciation <span style={{ color: '#9ca3af', fontSize: '14px' }}>Home • Appreciation</span></h1>
      </div>

      <div className="dh-toolbar">
        <input type="text" placeholder="Start typing to search" />
        <div style={{ display: 'flex', gap: '10px' }}>
          {selectedItems.length > 0 && (
            <button className="dh-deleteBtn"><Trash2 size={16} /> Delete ({selectedItems.length})</button>
          )}
          <button className="dh-primaryBtn"><Plus size={16} /> Add Appreciation</button>
        </div>
      </div>

      {loading ? (
        <PageLoader name="Appreciations" />
      ) : (
        <>
          <table className="dh-table">
            <thead>
              <tr>
                <th><input type="checkbox" checked={selectedItems.length === data.length && data.length > 0} onChange={toggleSelectAll} /></th>
                <th>Given To</th>
                <th>Award Name</th>
                <th>Given On</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id}>
                  <td><input type="checkbox" checked={selectedItems.includes(item.id)} onChange={() => toggleSelectItem(item.id)} /></td>
                  <td className="emp-info">
                    <img src={item.avatar} alt="avatar" className="emp-avatar" />
                    <div>
                      <div className="emp-name">{item.employee_name}</div>
                      <div className="emp-role">{item.role}</div>
                    </div>
                  </td>
                  <td><div className="award-cell"><Award size={16} /> {item.award_name}</div></td>
                  <td>{item.date}</td>
                  <td>
                    <button className="view-btn" onClick={() => setSelectedAppreciation(item)}>View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pagination-footer">
            <div>Showing 1 to {data.length} of {data.length} entries</div>
            <div className="pagination-controls">
              <button className="view-btn" disabled>Previous</button>
              <button className="view-btn" disabled>Next</button>
            </div>
          </div>
        </>
      )}
      
      {selectedAppreciation && (
        <AppreciationModal 
          data={selectedAppreciation} 
          onClose={() => setSelectedAppreciation(null)} 
        />
      )}
    </div>
  );
};

export default AppreciationPage;