import React, { useState, useEffect } from 'react';
import { getAttendance, markAttendance } from '../../api/employees';
import { Check, AlertCircle, X as XIcon, StarHalf, Plane, Star, Calendar } from 'lucide-react';

import '../../styles/employee-tabs.css'; 

const AttendanceTab = ({ employee }) => {
  const currentDate = new Date();
  const [year, setYear] = useState(currentDate.getFullYear().toString());
  const [month, setMonth] = useState((currentDate.getMonth() + 1).toString()); // 1-12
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

  // --- Fetch Live Data ---
  const fetchAttendance = async () => {
    if (!employee?.id) return;
    try {
      setLoading(true);
      const res = await getAttendance(employee.id, year, month);
      
      const dataMap = {};
      res.data.forEach(record => {
        dataMap[record.date] = record.status; 
      });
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

  // --- Handle Marking Attendance ---
  const handleMarkAttendance = async () => {
    try {
      await markAttendance(employee.id);
      alert("Attendance marked successfully!");
      fetchAttendance(); // Refresh the table
    } catch (error) {
      alert(error.response?.data?.error || "Failed to mark attendance.");
    }
  };

  // --- Calendar Math Helpers ---
  const getDaysInMonth = (year, month) => {
    const numDays = new Date(year, month, 0).getDate();
    const daysArray = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 1; i <= numDays; i++) {
      const dateObj = new Date(year, month - 1, i);
      const formattedDate = `${year}-${month.padStart(2, '0')}-${i.toString().padStart(2, '0')}`;
      daysArray.push({
        dayNumber: i,
        dayName: dayNames[dateObj.getDay()],
        fullDate: formattedDate
      });
    }
    return daysArray;
  };

  const daysInSelectedMonth = getDaysInMonth(year, month);

  // --- Icon Mapper ---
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
    <div className="attendance-tab-wrap">
      {/* Filters */}
      <div className="attendance-filters">
        <div className="filter-group">
          <label>Year</label>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="emp-input">
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Month</label>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="emp-input">
            {months.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Calendar Card */}
      <div className="attendance-card mt-24">
        {/* Legend */}
        <div className="attendance-legend">
          <strong>Note:</strong> 
          <span>⭐ Holiday</span> | <span>📅 Day Off</span> | <span><span style={{color:'#22c55e'}}>✔️</span> Present</span> | 
          <span><span style={{color:'#ef4444'}}>⭐</span> Half Day</span> | <span><span style={{color:'#eab308'}}>❗</span> Late</span> | 
          <span><span style={{color:'#94a3b8'}}>✖️</span> Absent</span> | <span>✈️ On Leave</span>
        </div>

        {/* Scrollable Table */}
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
              <tr>
                <td className="sticky-col">
                  <div className="att-employee-info">
                    <div className="dropdown-avatar fallback">
                      {getInitials(employee?.name || employee?.fullname)}
                    </div>
                    <div>
                      <div className="att-emp-name">{employee?.name || employee?.fullname || 'Employee'}</div>
                      <div className="att-emp-role">{employee?.role || employee?.designation || 'Staff'}</div>
                    </div>
                  </div>
                </td>
                
                {/* Render the status for every single day */}
                {daysInSelectedMonth.map(day => (
                  <td key={day.dayNumber}>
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