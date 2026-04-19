import React from 'react';
import { Check, AlertCircle, X as XIcon, StarHalf, Plane, Star, Calendar } from 'lucide-react';
import '../../styles/employee-tabs.css'; 

const AttendanceTable = ({ data, loading, month, year }) => {
  
  // ─── DYNAMIC CALENDAR GENERATOR ───
  const getDaysInMonth = (selectedYear, selectedMonth) => {
    const numDays = new Date(selectedYear, selectedMonth, 0).getDate();
    const daysArray = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 1; i <= numDays; i++) {
      const dateObj = new Date(selectedYear, selectedMonth - 1, i);
      // Ensures format perfectly matches 'YYYY-MM-DD'
      const formattedDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      
      daysArray.push({
        dayNumber: i,
        dayName: dayNames[dateObj.getDay()],
        fullDate: formattedDate
      });
    }
    return daysArray;
  };

  const daysInSelectedMonth = getDaysInMonth(year, month);

  // ─── LUCIDE ICON HELPERS ───
  const renderStatusIcon = (status) => {
    switch (status) {
      case 'Present': 
        return <Check size={16} color="#22c55e" strokeWidth={3} title="Present" />;
      
      case 'Late': 
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }} title="Late (But Present)">
            <Check size={16} color="#22c55e" strokeWidth={3} />
            <AlertCircle size={14} color="#eab308" />
          </div>
        );

      case 'Absent': 
        return <XIcon size={16} color="#94a3b8" strokeWidth={3} title="Absent" />;
      
      case 'Half Day': 
        return <StarHalf size={14} color="#ef4444" title="Half Day" />;
      
      case 'On Leave': 
        return <Plane size={14} color="#3b82f6" title="On Leave" />;
      
      case 'Holiday': 
        return <Star size={14} color="#eab308" title="Holiday" />;
      
      case 'Day Off': 
        return <Calendar size={14} color="#64748b" title="Day Off" />;
      
      default: 
        return <span style={{ color: '#cbd5e1' }}>-</span>;
    }
  };

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
  };

  return (
    <div className="attendance-card">
      
      {/* ─── UPDATED LEGEND (Using Lucide Icons) ─── */}
      <div className="attendance-legend" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
        <strong style={{ color: '#1e293b' }}>Note:</strong> 
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Star size={14} color="#eab308" /> Holiday</span> | 
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={14} color="#64748b" /> Day Off</span> | 
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Check size={16} color="#22c55e" strokeWidth={3} /> Present</span> | 
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><StarHalf size={14} color="#ef4444" /> Half Day</span> | 
        <span style={{ display: 'flex', alignItems: 'center', gap: '2px' }}><Check size={16} color="#22c55e" strokeWidth={3} /><AlertCircle size={14} color="#eab308" /> Late</span> | 
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><XIcon size={16} color="#94a3b8" strokeWidth={3} /> Absent</span> | 
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Plane size={14} color="#3b82f6" /> On Leave</span>
      </div>

      <div className="attendance-table-wrap">
        <table className="attendance-table">
          <thead>
            <tr>
              <th className="sticky-col">Employee</th>
              {daysInSelectedMonth.map(day => (
                <th key={day.dayNumber}>
                  <div className="day-num">{day.dayNumber}</div>
                  <div className="day-name">{day.dayName}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={daysInSelectedMonth.length + 1} style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                  Loading attendance records...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={daysInSelectedMonth.length + 1} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                  No records found for this month.
                </td>
              </tr>
            ) : (
              data.map((emp) => (
                <tr key={emp.id}>
                  {/* Sticky Profile Column */}
                  <td className="sticky-col">
                    <div className="att-employee-info">
                      <div className="dropdown-avatar fallback" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%', background: '#e2e8f0', color: '#475569', fontWeight: 'bold', fontSize: '12px' }}>
                        {getInitials(emp.name)}
                      </div>
                      <div>
                        <div className="att-emp-name">{emp.name}</div>
                        <div className="att-emp-role">{emp.role}</div>
                      </div>
                    </div>
                  </td>
                  
                  {/* Map over every single day in the month */}
                  {daysInSelectedMonth.map(day => (
                    <td key={day.dayNumber} style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                      {renderStatusIcon(emp.attendance[day.fullDate])}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AttendanceTable;