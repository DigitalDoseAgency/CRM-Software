import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getPayrollById, updatePayroll, deletePayroll } from "../../api/payroll";
import "../../styles/account-detail.css";

const CAN_MANAGE_ROLES = ["admin", "hr", "superadmin"];

const getCurrentRole = () =>
  (localStorage.getItem("role") || sessionStorage.getItem("role") || "").toLowerCase();

const PayrollDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const canManage = CAN_MANAGE_ROLES.includes(getCurrentRole());

  const [payroll, setPayroll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    const fetchPayroll = async () => {
      try {
        const data = await getPayrollById(id);
        setPayroll(data);
        setFormData(data);
      } catch (err) {
        console.error("Failed to fetch payroll", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPayroll();
  }, [id]);

  const handleUpdate = async () => {
    try {
      await updatePayroll(id, formData);
      setPayroll(formData);
      setIsEditing(false);
    } catch (err) {
      console.error("Failed to update payroll", err);
    }
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this payroll record?")) {
      await deletePayroll(id);
      navigate("/hr/payroll");
    }
  };

  if (loading) return <div className="ad-loading"><div className="ad-spinner" /> Loading...</div>;
  if (!payroll) return <div className="ad-loading"><p>Record not found.</p><button className="ad-back-btn" onClick={() => navigate("/hr/payroll")}>Back to Payroll</button></div>;

  return (
    <div className="ad-page">
      <div className="ad-scroll">
        <div className="ad-topbar">
          <div className="ad-breadcrumb">
            <span className="ad-dot" />
            <span className="ad-breadcrumb-link" onClick={() => navigate("/hr/payroll")}>Payroll</span>
            <span className="ad-breadcrumb-sep">›</span>
            <span className="ad-breadcrumb-current">{payroll.name}</span>
          </div>
          {/* Edit/Delete are admin/HR only - everyone else gets a read-only view */}
          {canManage && (
            <div style={{ display: 'flex', gap: '8px' }}>
              {isEditing ? (
                <button className="ad-edit-btn" onClick={handleUpdate} style={{ background: 'var(--red)', color: '#fff' }}>Save Changes</button>
              ) : (
                <button className="ad-edit-btn" onClick={() => setIsEditing(true)}>Edit</button>
              )}
              <button className="ad-edit-btn" style={{ background: '#fdecea', color: '#c0392b' }} onClick={handleDelete}>Delete</button>
            </div>
          )}
        </div>

        <div className="ad-content">
          <div className="ad-left">
            <div className="ad-card">
              <h3 className="ad-card-title">Salary Overview</h3>
              <div className="ad-grid">
                <div className="ad-field">
                  <span className="ad-label">Name</span>
                  {isEditing ? <input value={formData.name || ""} onChange={(e) => setFormData({...formData, name: e.target.value})} className="ad-comment-input" /> : <span className="ad-value">{payroll.name}</span>}
                </div>
                <div className="ad-field">
                  <span className="ad-label">Net Salary</span>
                  {isEditing ? <input type="number" value={formData.net_salary || ""} onChange={(e) => setFormData({...formData, net_salary: e.target.value})} className="ad-comment-input" /> : <span className="ad-value">₹{Number(payroll.net_salary).toLocaleString()}</span>}
                </div>
                <div className="ad-field">
                  <span className="ad-label">CTC</span>
                  {isEditing ? <input type="number" value={formData.ctc || ""} onChange={(e) => setFormData({...formData, ctc: e.target.value})} className="ad-comment-input" /> : <span className="ad-value">₹{Number(payroll.ctc).toLocaleString()}</span>}
                </div>
                <div className="ad-field">
                  <span className="ad-label">Status</span>
                  {isEditing ? (
                    <select value={formData.status || ""} onChange={(e) => setFormData({...formData, status: e.target.value})} className="ad-comment-input">
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="Processed">Processed</option>
                    </select>
                  ) : <span className="ad-value">{payroll.status}</span>}
                </div>
              </div>
            </div>
          </div>
          
          <div className="ad-right">
            <div className="ad-card">
              <h3 className="ad-card-section-title">Timeline</h3>
              <div className="ad-meta-row"><span className="ad-meta-label">Duration</span><span className="ad-meta-value">{payroll.duration}</span></div>
              <div className="ad-meta-row"><span className="ad-meta-label">Paid On</span><span className="ad-meta-value">{payroll.paid_on}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayrollDetail;