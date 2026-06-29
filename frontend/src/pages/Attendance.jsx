import React, { useState, useEffect } from 'react';
import { getAllAttendance } from '../api/employees'; 
import AttendanceToolbar from '../components/attendance/AttendanceToolbar';
import AttendanceTable from '../components/attendance/AttendanceTable';

const PageLoader = ({ name }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '50px' }}>
    <div style={{ 
      width: '40px', height: '40px', border: '4px solid #f3f3f3', 
      borderTop: '4px solid #c0392b', borderRadius: '50%', 
      animation: 'spin 1s linear infinite' 
    }}></div>
    <p style={{ marginTop: '12px', fontSize: '14px', fontWeight: '600', color: '#6b7280' }}>Loading {name}...</p>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

const AttendancePage = () => {
  const currentDate = new Date();
  
  const [year, setYear] = useState(currentDate.getFullYear().toString());
  const [month, setMonth] = useState((currentDate.getMonth() + 1).toString());
  
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCompanyAttendance = async () => {
    try {
      setLoading(true);
      const res = await getAllAttendance(month, year);
      
      const groupedData = {};
      
      (res.data || []).forEach(record => {
        if (!groupedData[record.employee_id]) {
          groupedData[record.employee_id] = {
            id: record.employee_id,
            name: record.employee_name,
            role: record.role || "Employee",
            attendance: {} 
          };
        }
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

      {loading ? (
        <PageLoader name="Attendance" />
      ) : (
        <AttendanceTable 
          data={attendanceData} 
          loading={loading}
          month={month} 
          year={year} 
        />
      )}

    </div>
  );
};

export default AttendancePage;