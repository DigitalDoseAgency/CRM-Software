import React, { useState, useEffect } from 'react';

const EditObjectiveModal = ({ isOpen, onClose, onSave, initialData }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => { if (initialData) setProgress(initialData.progress_percentage); }, [initialData]);

  const handleSave = () => {
    // The parent (PerformancePage) now owns the actual PUT request, since
    // it needs to go through the authenticated api client, not a raw
    // fetch() with no token. This just reports the new value back.
    onSave(initialData.id, progress);
  };

  if (!isOpen) return null;
  return (
    <div className="modal-overlay" style={{position:'fixed', top:0, left:0, width:'100%', height:'100%', background:'rgba(0,0,0,0.5)', display:'flex', justifyContent:'center', alignItems:'center'}}>
      <div style={{background:'#fff', padding:'20px', borderRadius:'8px', width:'300px'}}>
        <h3>Update Progress</h3>
        <input type="number" value={progress} onChange={(e) => setProgress(e.target.value)} style={{width:'100%', padding:'8px'}} />
        <button onClick={handleSave} style={{marginTop:'10px'}}>Save Changes</button>
        <button onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
};
export default EditObjectiveModal;