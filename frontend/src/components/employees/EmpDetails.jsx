import React, { useState, useEffect, useRef } from 'react';
import '../../styles/employee-details.css';
import '../../styles/employee-tabs.css'
import { ChevronLeft, Search, Filter, ChevronDown } from 'lucide-react';
import { getEmployeeProfile, getEmployees } from '../../api/employees';
import LeavesUserView from '../leaves/LeavesUserView'
import LeavesHistory from '../employees-tabs/LeavesHistory'; 
import AttendanceTab from '../employees-tabs/AttendanceTab';
import TasksTab from '../employees-tabs/TasksTab';
import DocumentsTab from '../employees-tabs/DocumentsTab';

const EmpDetails = ({ employee, onBack, onEmployeeSwitch }) => {
  // ─── 1. PAGE STATES ───
  const [activeTab, setActiveTab] = useState('Profile');
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  // ─── 2. TOOLBAR STATES (For the Employee Switcher) ───
  const [allEmployees, setAllEmployees] = useState([]); 
  const [searchTerm, setSearchTerm] = useState('');
  const [isEmpDropdownOpen, setIsEmpDropdownOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const empDropdownRef = useRef(null);

  // ─── 3. TABS STATES ───
  const [isMoreTabsOpen, setIsMoreTabsOpen] = useState(false);
  const moreTabsRef = useRef(null);

  const mainTabs = ['Profile', 'Projects', 'Tasks', 'Attendance', 'Leaves', 'Leaves Quota', 'Timesheet', 'Documents'];
  const moreTabs = ['Assets', 'Performance', 'Bank Details'];

  const empName = employee?.name || employee?.fullname || 'Employee';
  const empRole = employee?.role || employee?.designation || 'Unassigned';

  // ─── 4. FETCH DATA ───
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

    const fetchDropdownDirectory = async () => {
      try {
        const response = await getEmployees(); 
        setAllEmployees(response.data);
      } catch (error) {
        console.error("Failed to fetch directory for dropdown", error);
      }
    };

    fetchDetails();
    fetchDropdownDirectory();
  }, [employee]);

  // ─── 5. CLICK OUTSIDE LISTENERS ───
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (empDropdownRef.current && !empDropdownRef.current.contains(event.target)) {
        setIsEmpDropdownOpen(false);
      }
      if (moreTabsRef.current && !moreTabsRef.current.contains(event.target)) {
        setIsMoreTabsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ─── 6. HELPERS ───
  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
  };

  const filteredDropdownOptions = allEmployees.filter(emp => {
    const name = emp.name || emp.fullname || '';
    return name.toLowerCase().includes(menuSearch.toLowerCase());
  });

  return (
    <div>
      {/* ─── HEADER ─── */}
      <div className="emp-details-header">
        <div className="emp-dh-title">
          <ChevronLeft size={20} style={{ cursor: 'pointer' }} onClick={onBack} />
          {empName}
          <span className="emp-breadcrumb"> Home • Employees • {empName}</span>
        </div>
      </div>

      {/* ─── TOOLBAR & EMPLOYEE SWITCHER ─── */}
      <div className="emp-toolbar" style={{ marginBottom: '24px' }}>
        <div className="emp-tb-row" style={{ background: '#fff', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
          <div className="emp-tb-left" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            
            <div className="emp-filter-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: '#64748b' }}>
              <span>Employee:</span>
              <div ref={empDropdownRef} style={{ position: 'relative' }}>
                <div 
                  onClick={() => setIsEmpDropdownOpen(!isEmpDropdownOpen)}
                  style={{ width: '220px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: '#fff', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#1e293b', fontWeight: 500 }}>{empName}</span>
                  <ChevronDown size={14} style={{ color: '#94a3b8' }} />
                </div>

                {isEmpDropdownOpen && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', marginTop: '4px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', zIndex: 50 }}>
                    <div style={{ padding: '8px', borderBottom: '1px solid #e2e8f0' }}>
                      <input 
                        type="text" placeholder="Search..." value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)} onClick={(e) => e.stopPropagation()} autoFocus
                        style={{ width: '100%', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', outline: 'none' }}
                      />
                    </div>
                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {filteredDropdownOptions.map((emp) => {
                        const drpName = emp.name || emp.fullname;
                        return (
                          <div 
                            key={emp.id} 
                            style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', background: emp.id === employee.id ? '#f8fafc' : '#fff' }}
                            onClick={() => { 
                              setIsEmpDropdownOpen(false); setMenuSearch('');
                              if(onEmployeeSwitch) onEmployeeSwitch(emp); 
                            }}
                          >
                            <div style={{ width: '24px', height: '24px', background: '#e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 600, color: '#475569' }}>
                              {getInitials(drpName)}
                            </div>
                            <span style={{ fontSize: '13.5px', color: emp.id === employee.id ? 'var(--red)' : '#1e293b', fontWeight: emp.id === employee.id ? 600 : 400 }}>{drpName}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="emp-search-wrap" style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '12px', color: '#94a3b8' }} />
              <input 
                type="text" placeholder="Search tabs..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: '250px', padding: '8px 12px 8px 32px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
              />
            </div>

          </div>
          <div className="emp-tb-right">
            <button style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '8px 16px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#334155', fontWeight: 500 }}>
              <Filter size={14} /> Advanced Filters
            </button>
          </div>
        </div>
      </div>

      {/* ─── INLINED TABS NAVIGATION ─── */}
      <div className="emp-tabs-container" style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', borderTop: '1px solid #e2e8f0', marginBottom: '24px', width: '100%' }}>
        <div className="emp-tabs-scroll" style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', scrollbarWidth: 'none' }}>
          
          {mainTabs.map((tab) => (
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

          {/* "More" Dropdown inside Tabs */}
          <div ref={moreTabsRef} style={{ position: 'relative', background: '#f1f5f9' }}>
            <div 
              className={`emp-tab-item ${moreTabs.includes(activeTab) ? 'active' : ''}`}
              onClick={() => setIsMoreTabsOpen(!isMoreTabsOpen)}
              style={{ padding: '16px 24px', fontSize: '14.5px', fontWeight: moreTabs.includes(activeTab) ? 600 : 500, color: moreTabs.includes(activeTab) ? 'var(--text)' : '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              More <ChevronDown size={14} style={{ marginTop: '2px' }} />
              {moreTabs.includes(activeTab) && <div style={{ position: 'absolute', bottom: '-1px', left: 0, width: '100%', height: '3px', background: 'var(--red)' }} />}
            </div>

            {isMoreTabsOpen && (
              <div style={{ position: 'absolute', top: '100%', right: 0, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', boxShadow: '0 10px 15px rgba(0,0,0,0.1)', minWidth: '180px', zIndex: 100, padding: '8px 0' }}>
                {moreTabs.map((tab) => (
                  <div 
                    key={tab}
                    onClick={() => { setActiveTab(tab); setIsMoreTabsOpen(false); }}
                    style={{ padding: '10px 20px', fontSize: '14px', color: activeTab === tab ? 'var(--red)' : '#334155', fontWeight: activeTab === tab ? 600 : 400, background: activeTab === tab ? '#fef2f2' : 'transparent', cursor: 'pointer' }}
                  >
                    {tab}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── TAB CONTENT AREA ─── */}
      
      {/* 🌟 1. PROFILE TAB */}
      {activeTab === 'Profile' && (
        <div className="emp-grid">
          {loading ? (
            <div style={{ padding: '40px', color: '#64748b' }}>Loading profile data...</div>
          ) : (
            <>
              {/* Left Column */}
              <div>
                <div className="emp-card">
                  <div className="emp-profile-top">
                    <div style={{ width: '60px', height: '60px', fontSize: '20px', background: '#e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, color: '#475569' }}>
                      {getInitials(empName)}
                    </div>
                    <div className="emp-profile-info">
                      <h3>{empName}</h3>
                      <p>{empRole} • {details?.department || 'General'} | User Role: {employee?.userRole || 'Employee'}</p>
                      <p style={{ fontSize: '10px', marginTop: '8px' }}>Last login at {details?.lastLogin || '--'}</p>
                    </div>
                  </div>
                  <div className="emp-stats-row">
                    <div className="emp-stat-box"><p>Open Tasks</p><h5>{details?.stats?.openTasks || 0}</h5></div>
                    <div className="emp-stat-box"><p>Projects</p><h5>{details?.stats?.projects || 0}</h5></div>
                    <div className="emp-stat-box"><p>Hours Logged</p><h5>{details?.stats?.hoursLogged || 0}</h5></div>
                    <div className="emp-stat-box"><p>Tickets</p><h5>{details?.stats?.tickets || 0}</h5></div>
                  </div>
                </div>

                <div className="emp-card">
                  <h4>About</h4>
                  <p style={{ fontSize: '13px', color: '#334155', marginTop: '10px' }}>{details?.about || "No description provided."}</p>
                </div>

                <div className="emp-card">
                  <h4>Profile Info</h4>
                  <div className="emp-info-row"><div className="emp-info-label">Employee ID</div><div className="emp-info-val">{employee?.id}</div></div>
                  <div className="emp-info-row"><div className="emp-info-label">Full Name</div><div className="emp-info-val">{empName}</div></div>
                  <div className="emp-info-row"><div className="emp-info-label">Email</div><div className="emp-info-val">{employee?.email}</div></div>
                  <div className="emp-info-row"><div className="emp-info-label">Designation</div><div className="emp-info-val">{empRole}</div></div>
                </div>
              </div>

              {/* Right Column */}
              <div>
                <div className="emp-card">
                  <h4>Appreciation</h4>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                    {details?.appreciations?.length > 0 ? (
                      details.appreciations.map((icon, idx) => <div key={idx} style={{ background: '#f1f5f9', padding: '12px', borderRadius: '8px' }}>{icon}</div>)
                    ) : (
                      <p style={{ fontSize: '13px', color: '#94a3b8' }}>No awards yet.</p>
                    )}
                  </div>
                </div>

                <div className="emp-card">
                  <h4>Reporting Team</h4>
                  <p style={{ fontSize: '13px', color: '#334155', marginTop: '10px' }}>{details?.reportingTeam || "--"}</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <div className="emp-card">
                    <h4>Late Attendance</h4>
                    <h2 style={{ color: 'var(--red)', marginTop: '10px' }}>{details?.stats?.lateAttendance || 0}</h2>
                  </div>
                  <div className="emp-card">
                    <h4>Leaves Taken</h4>
                    <h2 style={{ color: 'var(--red)', marginTop: '10px' }}>{details?.stats?.leavesTaken || 0}</h2>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* 🌟 2. LEAVES TAB (The History Table) */}
      {activeTab === 'Leaves' && (
        <div className="emp-card-container">
           {/* Passing the specific employee ID down so the table only shows their leaves */}
           <LeavesHistory 
             employeeId={employee?.id} 
             onAddClick={() => console.log("Add Leave Clicked!")} 
           />
        </div>
      )}

      {/* 🌟 3. LEAVES QUOTA TAB */}
      {activeTab === 'Leaves Quota' && (
        <div className="emp-card">
          <h4>Leaves Quota Summary</h4>
          <LeavesUserView />
        </div>
      )}

      {/* OTHER PLACEHOLDERS */}
      {activeTab === 'Documents' && <div className="emp-card"><DocumentsTab employee={employee} /></div>}
      {activeTab === 'Tasks' && <div className="emp-card"><TasksTab employee={employee} /></div>}
      {activeTab === 'Attendance' && (
  <div className="emp-card-container">
    <AttendanceTab employee={employee} />
  </div>
)}
    </div>
  );
};

export default EmpDetails;