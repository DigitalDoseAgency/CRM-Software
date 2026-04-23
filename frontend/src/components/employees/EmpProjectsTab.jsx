import React, { useState, useEffect, useRef } from 'react';
import { MoreVertical, ChevronDown, Plus, Download } from 'lucide-react';

/* ─── CUSTOM STATUS DROPDOWN ───────────────────────────── */
const StatusDropdown = ({ currentStatus }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState(currentStatus);
  const ref = useRef();

  const statusOptions = [
    { label: 'in progress', color: '#3b82f6' }, // Blue
    { label: 'not started', color: '#64748b' }, // Gray
    { label: 'on hold', color: '#eab308' },     // Yellow
    { label: 'canceled', color: '#ef4444' },    // Red
    { label: 'finished', color: '#22c55e' }     // Green
  ];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeOption = statusOptions.find(opt => opt.label === status) || statusOptions[0];

  return (
    <div className={`proj-status-dropdown ${isOpen ? 'open' : ''}`} ref={ref}>
      <div className="proj-status-trigger" onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}>
        <div className="proj-status-label">
          <span className="proj-status-dot" style={{ backgroundColor: activeOption.color }}></span>
          {activeOption.label}
        </div>
        <ChevronDown size={14} style={{ color: '#64748b' }} />
      </div>

      {isOpen && (
        <div className="proj-status-menu">
          {statusOptions.map(opt => (
            <div
              key={opt.label}
              className={`proj-status-option ${status === opt.label ? 'selected' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setStatus(opt.label);
                setIsOpen(false);
              }}
            >
              <span className="proj-status-dot" style={{ backgroundColor: opt.color }}></span>
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── MAIN PROJECTS TAB COMPONENT ───────────────────────────── */
const EmpProjectsTab = () => {
  // Dummy data matching the screenshot
  const projects = [
    { id: 'RM', name: 'Restaurant Management', members: 4, start: '09-02-2026', end: '09-06-2026', client: 'Miss Vicky Pouros I', company: 'Price Inc', progress: 79, status: 'in progress', overdue: false },
    { id: 'TAM', name: 'Therapy and mental health support', members: 4, start: '09-01-2026', end: '09-05-2026', client: 'Damion Zieme IV', company: 'Koss Ltd', progress: null, status: 'in progress', overdue: false },
    { id: 'FAD', name: 'Fundraising and donation platform', members: 4, start: '09-11-2025', end: '09-03-2026', client: 'Prof. Margarette Ste', company: 'Emard-Stanton', progress: null, status: 'not started', overdue: true },
  ];

  return (
    <div className="proj-tab-container">
      
      {/* TOOLBAR */}
      <div className="proj-toolbar">
        <button className="emp-btn primary"><Plus size={16} /> Add Project</button>
        <button className="emp-btn"><Download size={14} /> Export</button>
      </div>

      {/* TABLE */}
      <div className="emp-table-card">
        <div className="table-responsive-wrap" style={{ maxHeight: 'none' }}>
          <table className="emp-table">
            <thead>
              <tr>
                <th style={{ width: '4%' }}><input type="checkbox" /></th>
                <th style={{ width: '8%' }}>Code ↕</th>
                <th style={{ width: '22%' }}>Project Name ↕</th>
                <th style={{ width: '12%' }}>Members</th>
                <th style={{ width: '12%' }}>Start Date ↕</th>
                <th style={{ width: '12%' }}>Deadline ↕</th>
                <th style={{ width: '16%' }}>Client ↕</th>
                <th style={{ width: '15%' }}>Status ↕</th>
                <th style={{ width: '7%', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((proj, idx) => (
                <tr key={idx}>
                  <td><input type="checkbox" /></td>
                  <td style={{ color: '#64748b' }}>{proj.id}</td>
                  <td style={{ fontWeight: 600, color: 'var(--text)' }}>{proj.name}</td>
                  
                  {/* STACKED AVATARS */}
                  <td>
                    <div className="proj-avatar-stack">
                      <img src={`https://i.pravatar.cc/150?img=${idx + 10}`} alt="member" />
                      <img src={`https://i.pravatar.cc/150?img=${idx + 20}`} alt="member" />
                      <img src={`https://i.pravatar.cc/150?img=${idx + 30}`} alt="member" />
                      <div className="proj-avatar-more">+{proj.members - 3}</div>
                    </div>
                  </td>
                  
                  <td>{proj.start}</td>
                  <td style={{ color: proj.overdue ? '#ef4444' : 'inherit', fontWeight: proj.overdue ? '600' : '500' }}>
                    {proj.end}
                  </td>
                  
                  {/* CLIENT INFO */}
                  <td>
                    <div className="emp-name-cell">
                      <img src={`https://i.pravatar.cc/150?img=${idx + 40}`} alt="client" className="emp-avatar" style={{ width: '32px', height: '32px' }} />
                      <div>
                        <div className="emp-name-text" style={{ fontSize: '13px' }}>{proj.client}</div>
                        <div className="emp-role-text">{proj.company}</div>
                      </div>
                    </div>
                  </td>
                  
                  {/* STATUS & PROGRESS */}
                  <td style={{ position: 'relative' }}>
                    {proj.progress !== null && (
                      <div className="proj-progress-bar">
                        <div className="proj-progress-fill" style={{ width: `${proj.progress}%` }}>{proj.progress}%</div>
                      </div>
                    )}
                    <StatusDropdown currentStatus={proj.status} />
                  </td>
                  
                  <td>
                    <button className="emp-action-btn"><MoreVertical size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PAGINATION FOOTER */}
        <div className="proj-pagination">
          <div className="proj-page-info">
            Show 
            <select className="styled-select" style={{ width: '60px', padding: '4px 8px', margin: '0 8px' }}>
              <option>10</option>
            </select>
            entries
          </div>
          <div className="proj-page-controls">
            <span style={{ marginRight: '16px', color: '#64748b' }}>Showing 1 to 3 of 3 entries</span>
            <button className="proj-page-btn disabled">Previous</button>
            <button className="proj-page-btn active">1</button>
            <button className="proj-page-btn">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmpProjectsTab;