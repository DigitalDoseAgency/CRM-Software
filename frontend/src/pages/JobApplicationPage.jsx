import React, { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/axiosConfig'; // Ensure this points to your configured Axios instance
import "../styles/account-detail.css";

const JobApplicationPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const jobTitle = location.state?.title || "Software Developer";

  const [files, setFiles] = useState([]);
  const [formData, setFormData] = useState({
    role: jobTitle, 
    name: '', 
    age: '', 
    contact: '', 
    email: '', 
    address: '', 
    qualification: '', 
    experience: '', 
    projects: '', 
    skills: '',
    relocate: 'Yes', 
    remote: 'Yes'
  });

  const jobRoles = ["Software Developer", "Software Tester", "Designer", "UI/UX developer"];

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length + files.length > 3) {
      alert("You can only attach up to 3 files.");
      return;
    }
    setFiles([...files, ...selectedFiles]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Create FormData for multipart/form-data submission
    const data = new FormData();
    Object.keys(formData).forEach(key => data.append(key, formData[key]));
    files.forEach(file => data.append('files', file));

    try {
      // POST request to your backend endpoint
      await api.post('/api/applications', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert("Application submitted successfully!");
      // Redirect back to dashboard to refresh stats
      navigate('/recruitment'); 
    } catch (error) {
      console.error("Submission failed:", error);
      alert("Failed to submit application. Please try again.");
    }
  };

  const inputStyle = { width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px' };
  const labelStyle = { display: 'block', marginBottom: '6px', fontWeight: '600', color: '#374151' };

  return (
    <div className="crm-page" style={{ padding: '24px' }}>
      <button className="ad-edit-btn" onClick={() => navigate(-1)} style={{ marginBottom: '20px' }}>← Back</button>
      
      <div className="crm-card" style={{ padding: '30px', borderRadius: '12px', background: '#ffffff', maxWidth: '800px', margin: '0 auto' }}>
        <h2 style={{ marginBottom: '24px', color: '#111827' }}>Application Form</h2>
        
        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Job Role Selection */}
          <div style={{ gridColumn: 'span 2' }}>
            <label style={labelStyle}>Applying for Role</label>
            <select style={inputStyle} value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}>
              {jobRoles.map(role => <option key={role} value={role}>{role}</option>)}
            </select>
          </div>

          <div><label style={labelStyle}>Full Name</label><input style={inputStyle} placeholder="John Doe" required onChange={(e) => setFormData({...formData, name: e.target.value})} /></div>
          <div><label style={labelStyle}>Age</label><input type="number" style={inputStyle} placeholder="25" onChange={(e) => setFormData({...formData, age: e.target.value})} /></div>
          <div><label style={labelStyle}>Contact Number</label><input style={inputStyle} placeholder="+91 XXXXX XXXXX" onChange={(e) => setFormData({...formData, contact: e.target.value})} /></div>
          <div><label style={labelStyle}>Email</label><input type="email" style={inputStyle} placeholder="email@example.com" required onChange={(e) => setFormData({...formData, email: e.target.value})} /></div>
          
          <div style={{ gridColumn: 'span 2' }}>
            <label style={labelStyle}>Address</label>
            <textarea style={{...inputStyle, height: '80px'}} placeholder="Current residing address" onChange={(e) => setFormData({...formData, address: e.target.value})} />
          </div>

          <div><label style={labelStyle}>Qualification</label><input style={inputStyle} placeholder="e.g. B.Tech in CSE" onChange={(e) => setFormData({...formData, qualification: e.target.value})} /></div>
          <div><label style={labelStyle}>Work Experience</label><input style={inputStyle} placeholder="e.g. 2 years" onChange={(e) => setFormData({...formData, experience: e.target.value})} /></div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={labelStyle}>Projects & Certifications</label>
            <textarea style={{...inputStyle, height: '120px'}} placeholder="List your projects and certifications here..." onChange={(e) => setFormData({...formData, projects: e.target.value})} />
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={labelStyle}>Skills</label>
            <input style={inputStyle} placeholder="React, Node.js, SQL..." onChange={(e) => setFormData({...formData, skills: e.target.value})} />
          </div>
          
          <div><label style={labelStyle}>Willing to Relocate?</label><select style={inputStyle} onChange={(e) => setFormData({...formData, relocate: e.target.value})}><option>Yes</option><option>No</option></select></div>
          <div><label style={labelStyle}>Willing to Work Remotely?</label><select style={inputStyle} onChange={(e) => setFormData({...formData, remote: e.target.value})}><option>Yes</option><option>No</option></select></div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={labelStyle}>Attach Resume/Cover Letter (Max 3 files)</label>
            <input type="file" multiple onChange={handleFileChange} style={{...inputStyle, border: '1px dashed #9ca3af', cursor: 'pointer' }} />
            <div style={{ marginTop: '10px', fontSize: '12px', color: '#6b7280' }}>
              {files.map((f, i) => <div key={i}>• {f.name}</div>)}
            </div>
          </div>

          <button type="submit" className="ad-edit-btn" style={{ gridColumn: 'span 2', background: '#ef4444', color: '#fff', padding: '14px', borderRadius: '8px', fontSize: '16px', fontWeight: '600' }}>
            Submit Application
          </button>
        </form>
      </div>
    </div>
  );
};

export default JobApplicationPage;