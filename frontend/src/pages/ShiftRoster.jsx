import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import '../styles/roster.css';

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

const ShiftRoster = () => {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(new Date('2026-06-15'));

  useEffect(() => {
    const fetchShifts = async () => {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      try {
        const res = await axios.get("http://localhost:5000/api/shifts", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setShifts(res.data);
      } catch (err) {
        console.error("Failed to fetch shifts:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchShifts();
  }, []);

  const { employeeMap, dateRange } = useMemo(() => {
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      return d.toISOString().split('T')[0];
    });
    
    const empMap = {};
    shifts.forEach(s => {
      if (!empMap[s.employee_name]) empMap[s.employee_name] = {};
      empMap[s.employee_name][s.shift_date] = s;
    });
    return { employeeMap: empMap, dateRange: dates };
  }, [shifts, startDate]);

  return (
    <div className="dh-page">
      <div className="nav-bar">
        <button onClick={() => { const d = new Date(startDate); d.setDate(d.getDate()-7); setStartDate(d); }}>&lt; Prev Week</button>
        <span>{startDate.toDateString()} - {new Date(new Date(startDate).setDate(startDate.getDate()+6)).toDateString()}</span>
        <button onClick={() => { const d = new Date(startDate); d.setDate(d.getDate()+7); setStartDate(d); }}>Next Week &gt;</button>
      </div>
      
      <table className="roster-table">
        <thead>
          <tr>
            <th>Employee</th>
            {dateRange.map(d => <th key={d}>{d.slice(5)}</th>)}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="8"><PageLoader name="Shift Roster" /></td></tr>
          ) : (
            Object.keys(employeeMap).map(name => (
              <tr key={name}>
                <td className="emp-col">{name}</td>
                {dateRange.map(d => (
                  <td key={d}>
                    {employeeMap[name][d] ? (
                      <div className={`shift-card ${employeeMap[name][d].shift_type.toLowerCase().replace(" ", "-")}`}>
                        <div className="s-name">{employeeMap[name][d].shift_type.toUpperCase()}</div>
                        <div className="s-time">{employeeMap[name][d].start_time.slice(0,5)} - {employeeMap[name][d].end_time.slice(0,5)}</div>
                      </div>
                    ) : <div className="empty">-</div>}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ShiftRoster;