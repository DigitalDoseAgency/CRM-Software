import React, { useState, useEffect } from 'react';
import { getAttendance, markAttendance } from '../../api/employees';
import { Check, AlertCircle, X as XIcon, StarHalf, Plane, Star, Calendar } from 'lucide-react';
import '../../styles/employee-tabs.css'; 

const AttendanceTab = ({ employee }) => {
  const currentDate = new Date();
  const [year, setYear] = useState(currentDate.getFullYear().toString());
  const [month, setMonth] = useState((currentDate.getMonth() + 1).toString());
  const [attendanceData, setAttendanceData] = useState({});
  const [loading, setLoading] = useState(false);

  const months = [
    { value: '1', label: 'January' }, { value: '2', label: 'February' },
    { value: '3', label: 'March' }, { value: '4', label: 'April' },
    { value: '5', label: 'May' }, { value: '6', label: 'June' },
    { value: '7', label: 'July' }, { value: '8', label: 'August' },
    { value: '9', label: 'September' }, { value: '10', label: 'October' },
    { value: '11', label: 'November' }, { value: '12', label: 'December' }
  ];

  const fetchAttendance = async () => {
    if (!employee?.id) return;
    try {
      setLoading(true);
      const res = await getAttendance(employee.id, year, month);
      const dataMap = {};
      if (res.data && Array.isArray(res.data)) {
        res.data.forEach(record => {
          dataMap[record.date] = record.status; 
        });
      }
      setAttendanceData(dataMap);
    } catch (error) {
      console.error("Failed to fetch attendance:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [employee, year, month]);

  const getDaysInMonth = (y, m) => {
    const numDays = new Date(y, m, 0).getDate();
    const daysArray = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 1; i <= numDays; i++) {
      const dateObj = new Date(y, m - 1, i);
      const formattedDate = `${y}-${m.padStart(2, '0')}-${i.toString().padStart(2, '0')}`;
      daysArray.push({
        dayNumber: i,
        dayName: dayNames[dateObj.getDay()],
        fullDate: formattedDate
      });
    }
    return daysArray;
  };

  const daysInSelectedMonth = getDaysInMonth(year, month);

  const renderStatusIcon = (status) => {
    switch (status) {
      case 'Present': return <Check size={16} color="#22c55e" strokeWidth={3} title="Present" />;
      case 'Late': return <div style={{display:'flex', alignItems:'center', justifyContent:'center', gap:'2px'}} title="Late"><Check size={16} color="#22c55e" strokeWidth={3} /><AlertCircle size={14} color="#eab308" /></div>;
      case 'Absent': return <XIcon size={16} color="#94a3b8" strokeWidth={3} title="Absent" />;
      case 'Half Day': return <StarHalf size={14} color="#ef4444" title="Half Day" />;
      case 'On Leave': return <Plane size={14} color="#3b82f6" title="On Leave" />;
      case 'Holiday': return <Star size={14} color="#eab308" title="Holiday" />;
      case 'Day Off': return <Calendar size={14} color="#64748b" title="Day Off" />;
      default: return <span style={{ color: '#e2e8f0' }}>-</span>;
    }
  };

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
  };

  return (
    <div className="attendance-tab-wrap">
      <div className="attendance-filters" style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
        <div className="filter-group">
          <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Year</label>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="emp-input" style={{ padding: '8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>
        </div>
        <div className="filter-group">
          <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Month</label>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="emp-input" style={{ padding: '8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
      </div>

      <div className="attendance-card">
        <div className="attendance-legend" style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <strong>Note:</strong> 
          <span>⭐ Holiday</span> | <span>📅 Day Off</span> | <span>✔️ Present</span> | 
          <span>⭐ Half Day</span> | <span>❗ Late</span> | <span>✖️ Absent</span> | <span>✈️ On Leave</span>
        </div>

        <div className="attendance-table-wrap" style={{ overflowX: 'auto' }}>
          <table className="attendance-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center' }}>
            <thead>
              <tr>
                <th className="sticky-col" style={{ textAlign: 'left', padding: '12px', borderBottom: '1px solid #e2e8f0' }}>Employee</th>
                {daysInSelectedMonth.map(day => (
                  <th key={day.fullDate} style={{ padding: '8px', borderBottom: '1px solid #e2e8f0', minWidth: '40px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 600 }}>{day.dayNumber}</div>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>{day.dayName}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="sticky-col" style={{ textAlign: 'left', padding: '12px', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', background: '#e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                      {getInitials(employee?.name || employee?.fullname)}
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>{employee?.name || employee?.fullname}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>{employee?.role || 'Staff'}</div>
                    </div>
                  </div>
                </td>
                {daysInSelectedMonth.map(day => (
                  <td key={day.fullDate} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    {loading ? '...' : renderStatusIcon(attendanceData[day.fullDate])}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AttendanceTab;