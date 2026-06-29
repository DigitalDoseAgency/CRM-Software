import React, { useState, useEffect } from 'react';
import '../../styles/employee-details.css';
import '../../styles/employee-tabs.css';
import { ChevronLeft } from 'lucide-react';
import { getEmployeeProfile } from '../../api/employees';
import LeavesUserView from '../leaves/LeavesUserView';
import LeavesHistory from '../employees-tabs/LeavesHistory'; 
import AttendanceTab from '../employees-tabs/AttendanceTab';
import TasksTab from '../employees-tabs/TasksTab';
import DocumentsTab from '../employees-tabs/DocumentsTab';
import EmpProjectsTab from './EmpProjectsTab';

const EmpDetails = ({ employee, onBack }) => {
  const [activeTab, setActiveTab] = useState('Profile');
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  const empName = employee?.name || employee?.fullname || 'Employee';
  const empRole = employee?.role || employee?.designation || 'Unassigned';

  useEffect(() => {
    const fetchDetails = async () => {
      if (!employee?.id) return;
      try {
        setLoading(true);
        const response = await getEmployeeProfile(employee.id);
        setDetails(response.data);
      } catch (error) {
        console.error("Failed to fetch employee details", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [employee]);

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
  };

  return (
    <div>
      <div className="emp-details-header">
        <div className="emp-dh-title">
          <ChevronLeft size={20} style={{ cursor: 'pointer' }} onClick={onBack} />
          {empName}
          <span className="emp-breadcrumb"> Home • Employees • {empName}</span>
        </div>
      </div>

      {/* Static Header instead of Toolbar with Dropdown */}
      <div style={{ background: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '24px', fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>
        Viewing Employee: <span style={{ color: '#64748b', fontWeight: 400 }}>{empName}</span>
      </div>

      <div className="emp-tabs-container" style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', borderTop: '1px solid #e2e8f0', marginBottom: '24px', width: '100%' }}>
        <div className="emp-tabs-scroll" style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', scrollbarWidth: 'none' }}>
          {['Profile', 'Projects', 'Tasks', 'Attendance', 'Leaves', 'Leaves Quota', 'Documents'].map((tab) => (
            <div 
              key={tab}
              className={`emp-tab-item ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
              style={{ padding: '16px 24px', fontSize: '14.5px', fontWeight: activeTab === tab ? 600 : 500, color: activeTab === tab ? 'var(--text)' : '#64748b', cursor: 'pointer', borderRight: '1px solid #e2e8f0', whiteSpace: 'nowrap', position: 'relative' }}
            >
              {tab}
              {activeTab === tab && <div style={{ position: 'absolute', bottom: '-1px', left: 0, width: '100%', height: '3px', background: 'var(--red)' }} />}
            </div>
          ))}
        </div>
      </div>

      {activeTab === 'Profile' && (
        <div className="emp-grid">
          {loading ? <div>Loading...</div> : (
            <>
              <div>
                <div className="emp-card">
                   <div className="emp-profile-top">
                     <div style={{ width: '60px', height: '60px', fontSize: '20px', background: '#e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, color: '#475569' }}>{getInitials(empName)}</div>
                     <div className="emp-profile-info"><h3>{empName}</h3><p>{empRole} • {details?.department || 'General'}</p></div>
                   </div>
                </div>
                <div className="emp-card">
                  <h4>Profile Info</h4>
                  <div className="emp-info-row"><div className="emp-info-label">Employee ID</div><div className="emp-info-val">{employee?.id}</div></div>
                  <div className="emp-info-row"><div className="emp-info-label">Email</div><div className="emp-info-val">{employee?.email}</div></div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
      
      {activeTab === 'Projects' && <div className="emp-card"><EmpProjectsTab /></div>}
      {activeTab === 'Tasks' && <div className="emp-card"><TasksTab employee={employee} /></div>}
      {activeTab === 'Attendance' && <div className="emp-card"><AttendanceTab employee={employee} /></div>}
      {activeTab === 'Leaves' && <div className="emp-card"><LeavesHistory employeeId={employee?.id} /></div>}
      {activeTab === 'Leaves Quota' && <div className="emp-card"><LeavesUserView /></div>}
      {activeTab === 'Documents' && <div className="emp-card"><DocumentsTab employee={employee} /></div>}
    </div>
  );
};

export default EmpDetails;