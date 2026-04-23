import React from 'react';
import { Download, Upload, List, User, Clock } from 'lucide-react';
import '../../styles/employee-tabs.css'; 

const AttendanceToolbar = ({ month, setMonth, year, setYear }) => {
  
  // Dynamically generate the last 5 years up to the current year
  const currentYear = new Date().getFullYear();
  const yearsArray = Array.from({ length: 5 }, (_, i) => (currentYear - i).toString());

  const months = [
    { value: '1', label: 'January' }, { value: '2', label: 'February' },
    { value: '3', label: 'March' }, { value: '4', label: 'April' },
    { value: '5', label: 'May' }, { value: '6', label: 'June' },
    { value: '7', label: 'July' }, { value: '8', label: 'August' },
    { value: '9', label: 'September' }, { value: '10', label: 'October' },
    { value: '11', label: 'November' }, { value: '12', label: 'December' }
  ];

  return (
    <>
      {/* ─── FILTER BAR ─── */}
      <div className="attendance-filters" style={{ background: '#fff', padding: '16px 24px', borderRadius: '8px', border: '1px solid #e2e8f0', flexWrap: 'wrap', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#64748b', fontSize: '14px' }}>
          <span>Month</span> 
          <select value={month} onChange={(e) => setMonth(e.target.value)} style={{ border: 'none', fontWeight: 600, color: '#1e293b', outline: 'none', cursor: 'pointer' }}>
            {months.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#64748b', fontSize: '14px' }}>
          <span>Year</span> 
          <select value={year} onChange={(e) => setYear(e.target.value)} style={{ border: 'none', fontWeight: 600, color: '#1e293b', outline: 'none', cursor: 'pointer' }}>
            {yearsArray.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── ACTION BAR ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>        
        <div style={{ display: 'flex', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', overflow: 'hidden' }}>
          <button style={{ padding: '8px 12px', background: '#0f172a', color: '#fff', border: 'none', cursor: 'pointer' }}><List size={16} /></button>
          <button style={{ padding: '8px 12px', background: '#fff', color: '#64748b', border: 'none', borderLeft: '1px solid #e2e8f0', cursor: 'pointer' }}><User size={16} /></button>
          <button style={{ padding: '8px 12px', background: '#fff', color: '#64748b', border: 'none', borderLeft: '1px solid #e2e8f0', cursor: 'pointer' }}><Clock size={16} /></button>
        </div>
      </div>
    </>
  );
};

export default AttendanceToolbar;