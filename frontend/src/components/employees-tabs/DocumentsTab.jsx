import React, { useState, useEffect } from 'react';
import { PlusCircle, FileText, Upload, Eye } from 'lucide-react';
import { getEmployeeDocuments, uploadDocument } from '../../api/employees';
import usePermissions from '../../hooks/usePermissions';
import '../../styles/employee-tabs.css'; 
import '../../styles/documents.css';

const DocumentsTab = ({ employee }) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { canManage } = usePermissions();
  
  // Upload Form States
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [docName, setDocName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const fetchDocuments = async () => {
      if (!employee?.id) return;
      try {
        setLoading(true);
        const res = await getEmployeeDocuments(employee.id);
        setDocuments(res.data || []);
      } catch (error) {
        console.error("Failed to fetch documents:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, [employee?.id]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!canManage) {
      alert("Permission denied. Only Admin and HR can upload documents.");
      return;
    }
    if (!docName || !selectedFile) {
      alert("Please provide a document name and select a file.");
      return;
    }

    try {
      setIsUploading(true);
      await uploadDocument(employee.id, docName, selectedFile);
      
      // Reset form and refresh table
      setDocName('');
      setSelectedFile(null);
      setShowUploadForm(false);
      
      // Fetch fresh data from the server
      const res = await getEmployeeDocuments(employee.id);
      setDocuments(res.data || []);
      alert("Document uploaded successfully!");
    } catch (error) {
      alert(error.response?.data?.error || "Failed to upload document.");
      console.error("Upload error:", error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="documents-tab-wrap">
      <div className="emp-card">
        
        {/* Header Section */}
        <div className="doc-header">
          <h3>Documents</h3>
          {canManage && (
            <button 
              className="btn-add-file"
              onClick={() => setShowUploadForm(!showUploadForm)}
            >
              <PlusCircle size={16} /> {showUploadForm ? "Cancel Upload" : "Add Files"}
            </button>
          )}
        </div>

        {/* Upload Form */}
        {canManage && showUploadForm && (
          <form onSubmit={handleUpload} className="doc-upload-form">
            <div className="ld-grid-2">
              <div className="ld-form-group">
                <label>Document Name <span className="text-red">*</span></label>
                <input 
                  type="text" 
                  placeholder="e.g. Aadhar Card, Degree Certificate" 
                  value={docName} 
                  onChange={(e) => setDocName(e.target.value)} 
                  className="ld-input" 
                  required 
                />
              </div>
              <div className="ld-form-group">
                <label>Select File <span className="text-red">*</span></label>
                <input 
                  type="file" 
                  onChange={(e) => setSelectedFile(e.target.files[0])} 
                  className="ld-input" 
                  style={{ padding: '6px' }}
                  required 
                />
              </div>
            </div>
            <button type="submit" className="emp-btn primary mt-16" disabled={isUploading}>
              <Upload size={16} style={{ marginRight: '6px' }}/> {isUploading ? "Uploading..." : "Upload Document"}
            </button>
          </form>
        )}

        {loading ? (
          <div className="table-loading">
            <div className="loading-spinner" />
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          /* 🌟 Empty state using new class */
          <div className="doc-empty-state">
            <FileText size={48} />
            <p>- No file uploaded -</p>
          </div>
        ) : (
          /* 🌟 Table using new classes */
          <div className="doc-table-wrapper">
            <table className="doc-table"> 
              <thead>
                <tr>
                  <th>Sr No.</th>
                  <th>Document Name</th>
                  <th>Uploaded On</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc, index) => (
                  <tr key={doc.id}>
                    <td>{index + 1}</td>
                    <td className="doc-name">{doc.document_name}</td>
                    <td>{doc.uploaded_at ? doc.uploaded_at.split('T')[0] : '--'}</td>
                    <td>
                      {/* 🌟 Button using new class */}
                      <a 
                        href={doc.file_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="btn-view-doc"
                      >
                        <Eye size={14} /> View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};

export default DocumentsTab;