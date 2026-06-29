import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { getPerformanceObjectives } from '../api/performance';
import AddObjectiveModal from '../components/performance/AddObjectiveModal';
import EditObjectiveModal from '../components/performance/EditObjectiveModal';
import '../styles/appreciation.css';

const PerformancePage = () => {
  // Full State Declarations
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);

  // Initialize and inject styles
  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      .dh-page { padding: 20px; }
      .dh-header { margin-bottom: 20px; }
      .dh-toolbar { display: flex; justify-content: space-between; margin-bottom: 20px; }
      .dh-primaryBtn { background-color: #b91c1c; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 8px; }
      .dh-table { width: 100%; border-collapse: collapse; margin-top: 10px; background: white; border-radius: 8px; overflow: hidden; }
      .dh-table th { text-align: left; padding: 16px; background-color: #f9fafb; font-weight: 600; color: #374151; }
      .dh-table td { padding: 16px; border-bottom: 1px solid #f3f4f6; color: #374151; }
      .action-btn { background: none; border: none; cursor: pointer; padding: 4px; }
      .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; z-index: 1000; }
      .modal-content { background: #fff; padding: 24px; border-radius: 8px; width: 400px; border: 1px solid #e5e7eb; }
    `;
    document.head.appendChild(style);
    
    fetchPerformanceData();
    
    return () => document.head.removeChild(style);
  }, []);

  // Fetch logic with Stable Sorting
  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const res = await getPerformanceObjectives();
      // Ensure data stays in a consistent order by sorting by ID
      const sortedData = (res.data || []).sort((a, b) => a.id - b.id);
      setData(sortedData);
      setError(null);
    } catch (err) {
      console.error("Fetch Error:", err);
      setError("Unable to load performance data. Please ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  // CRUD Delete Logic
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this objective?")) {
      try {
        const response = await fetch(`/api/performance_objectives/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error("Delete failed");
        fetchPerformanceData();
      } catch (err) {
        console.error(err);
        alert("Failed to delete objective.");
      }
    }
  };

  // CRUD Save Logic
  const handleSaveObjective = async (formData) => {
    if (!formData.objective_name || !formData.owner_id) {
      alert("Please fill in all required fields.");
      return;
    }

    try {
      const response = await fetch('/api/performance_objectives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error("Failed to save objective");
      
      setIsAddModalOpen(false);
      fetchPerformanceData();
    } catch (err) {
      console.error(err);
      alert("Error saving objective. Please check your connection.");
    }
  };

  // Filtering Logic
  const filteredData = data.filter((item) =>
    (item.objective_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (item.fullname?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (item.department?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  // Loading State UI
  if (loading) return (
    <div className="dh-page">
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', width: '100%' }}>
        <div style={{ 
          width: '40px', height: '40px', border: '4px solid #f3f3f3', 
          borderTop: '4px solid #f08080', borderRadius: '50%', 
          animation: 'spin 1s linear infinite' 
        }}></div>
      </div>
    </div>
  );

  // Error State UI
  if (error) return <div className="dh-page" style={{ color: 'red', padding: '20px' }}>{error}</div>;

  // Main Render
  return (
    <div className="dh-page">
      <div className="dh-header">
        <h1>Performance <span style={{ color: '#9ca3af', fontSize: '14px' }}>Home • Performance</span></h1>
      </div>

      <div className="dh-toolbar">
        <input 
          type="text" 
          placeholder="Search objectives..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ padding: '10px', width: '300px', borderRadius: '6px', border: '1px solid #d1d5db' }}
        />
        <button className="dh-primaryBtn" onClick={() => setIsAddModalOpen(true)}>
          <Plus size={16} /> Add Objective
        </button>
      </div>

      <table className="dh-table">
        <thead>
          <tr>
            <th>Objective</th>
            <th>Owner</th>
            <th>Department</th>
            <th>Start Date</th>
            <th>End Date</th>
            <th>Progress & Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredData.length > 0 ? (
            filteredData.map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 600 }}>{item.objective_name}</td>
                <td>{item.fullname || 'Unassigned'}</td>
                <td>{item.department}</td>
                <td>{item.start_date}</td>
                <td>{item.end_date}</td>
                <td>
                  <div style={{ width: '150px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#27ae60' }}>{item.progress_percentage}%</div>
                    <div style={{ height: '6px', background: '#e5e7eb', borderRadius: '3px', marginTop: '4px' }}>
                      <div style={{ width: `${item.progress_percentage}%`, height: '100%', background: '#27ae60', borderRadius: '3px' }}></div>
                    </div>
                    <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: '2px' }}>{item.status}</div>
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="action-btn" onClick={() => setEditData(item)} title="Edit">
                      <Edit2 size={18} color="#3b82f6" />
                    </button>
                    <button className="action-btn" onClick={() => handleDelete(item.id)} title="Delete">
                      <Trash2 size={18} color="#ef4444" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          ) : (
            <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>No matching objectives found.</td></tr>
          )}
        </tbody>
      </table>

      {/* Modals */}
      <AddObjectiveModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        onSave={handleSaveObjective}
      />
      
      <EditObjectiveModal 
        isOpen={!!editData} 
        initialData={editData}
        onClose={() => setEditData(null)} 
        onSave={() => { setEditData(null); fetchPerformanceData(); }}
      />
    </div>
  );
};

export default PerformancePage;