import React, { useState, useEffect } from 'react';
import { Send } from 'lucide-react';
import api from '../../api/axiosConfig';

const PayrollToolbar = ({ onFilterChange, onGenerate }) => {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  // State for dropdowns
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedEmp, setSelectedEmp] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [deptRes, empRes] = await Promise.all([
          api.get('/api/departments'),
          api.get('/api/employees')
        ]);
        setDepartments(deptRes.data);
        setEmployees(empRes.data);
      } catch (err) {
        console.error("Error fetching toolbar data:", err);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="dh-toolbar" style={{ 
      padding: '16px 20px', 
      borderBottom: '1px solid var(--border)', 
      background: 'var(--card-bg)', 
      display: 'grid',
      gridTemplateColumns: '1fr auto', 
      gap: '20px',
      alignItems: 'center'
    }}>
      
      {/* Spacer for layout consistency */}
      <div></div>

      {/* Filter Controls and Generate Trigger */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'flex-end' }}>
        <select 
          value={selectedDept}
          onChange={(e) => { 
            setSelectedDept(e.target.value); 
            onFilterChange('department', e.target.value); 
          }} 
          style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', border: '1.5px solid var(--border)', fontSize: '13px', minWidth: '150px' }}
        >
          <option value="">Department</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.id}>{dept.name}</option>
          ))}
        </select>

        <select 
          value={selectedEmp}
          onChange={(e) => { 
            setSelectedEmp(e.target.value); 
            onFilterChange('employee_id', e.target.value); 
          }} 
          style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', border: '1.5px solid var(--border)', fontSize: '13px', minWidth: '150px' }}
        >
          <option value="">Select Employee</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>{emp.name}</option>
          ))}
        </select>

        <button 
          onClick={onGenerate}
          className="dh-primaryBtn" 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px', 
            padding: '11px 18px', 
            fontSize: '13px', 
            fontWeight: '700', 
            whiteSpace: 'nowrap' 
          }}
        >
          <Send size={14} /> Generate
        </button>
      </div>
    </div>
  );
};

export default PayrollToolbar;