import React, { useState, useEffect } from 'react';
import { getAllAttendance } from '../api/employees'; // Ensure this exists in your api file
import AttendanceToolbar from '../components/attendance/AttendanceToolbar';
import AttendanceTable from '../components/attendance/AttendanceTable';

const AttendancePage = () => {
  const currentDate = new Date();
  
  // ─── DYNAMIC STATES (Defaults to current month/year) ───
  const [year, setYear] = useState(currentDate.getFullYear().toString());
  const [month, setMonth] = useState((currentDate.getMonth() + 1).toString());
  
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(false);

  // ─── FETCH & TRANSFORM DATA ───
  const fetchCompanyAttendance = async () => {
    try {
      setLoading(true);
      const res = await getAllAttendance(month, year);
      
      // Transform raw DB rows into grouped data per employee
      const groupedData = {};
      
      (res.data || []).forEach(record => {
        if (!groupedData[record.employee_id]) {
          groupedData[record.employee_id] = {
            id: record.employee_id,
            name: record.employee_name,
            role: record.role || "Employee",
            attendance: {} // Will hold { "2026-04-01": "Present", ... }
          };
        }
        // Map the status to the exact date string
        if (record.date) {
          groupedData[record.employee_id].attendance[record.date] = record.status;
        }
      });

      setAttendanceData(Object.values(groupedData));
    } catch (error) {
      console.error("Failed to fetch company attendance:", error);
    } finally {
      setLoading(false);
    }
  };

  // Refetch when month or year changes
  useEffect(() => {
    fetchCompanyAttendance();
  }, [month, year]);

  return (
    <div className="attendance-page-wrapper" style={{ padding: '24px', background: '#f1f5f9', minHeight: '100vh' }}>
      
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ margin: 0, fontSize: '22px', color: '#1e293b' }}>Company Attendance</h2>
        <span style={{ fontSize: '13px', color: '#64748b' }}>Home • HR • Attendance</span>
      </div>

      <AttendanceToolbar 
        month={month} 
        setMonth={setMonth} 
        year={year} 
        setYear={setYear} 
      />

      <AttendanceTable 
        data={attendanceData} 
        loading={loading}
        month={month} 
        year={year} 
      />

    </div>
  );
};

export default AttendancePage;