import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPayrollData } from '../api/payroll';
import PayrollToolbar from '../components/payroll/PayrollToolbar';
import '../styles/payroll.css';

const PayrollPage = () => {
  const navigate = useNavigate();
  const [payroll, setPayroll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ department: '', employee_id: '' });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getPayrollData(filters.department, filters.employee_id, {});
      setPayroll(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching payroll:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="emp-page">
      <div className="crm-card" style={{ marginBottom: '20px' }}>
        <PayrollToolbar onFilterChange={handleFilterChange} onGenerate={fetchData} />
      </div>

      <div className="crm-card">
        <div className="table-responsive">
          <table className="dh-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ textAlign: 'left', background: '#f9fafb', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '14px' }}>Name</th>
                <th style={{ padding: '14px' }}>Net Salary</th>
                <th style={{ padding: '14px' }}>CTC</th>
                <th style={{ padding: '14px' }}>Duration</th>
                <th style={{ padding: '14px' }}>Paid On</th>
                <th style={{ padding: '14px' }}>Status</th>
                <th style={{ padding: '14px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>
                    <div className="spinner"></div>
                    <p className="loading-text">Loading Payroll...</p>
                  </td>
                </tr>
              ) : payroll.length > 0 ? (
                payroll.map((row) => (
                  <tr key={row.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px' }}>{row.name || "N/A"}</td>
                    <td style={{ padding: '14px' }}>₹{Number(row.net_salary).toLocaleString()}</td>
                    <td style={{ padding: '14px' }}>₹{Number(row.ctc).toLocaleString()}</td>
                    <td style={{ padding: '14px' }}>{row.duration || "N/A"}</td>
                    <td style={{ padding: '14px' }}>
                      {row.paid_on && row.paid_on !== "None" ? row.paid_on.split(' ')[0] : "Pending"}
                    </td>
                    <td style={{ padding: '14px' }}>
                      <span className={`status-${row.status?.toLowerCase()}`}>
                        {row.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px' }}>
                      <button 
                        style={{ color: 'var(--blue)', border: 'none', background: 'none', cursor: 'pointer' }}
                        onClick={() => navigate(`/hr/payroll/${row.id}`)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No payroll data found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PayrollPage;