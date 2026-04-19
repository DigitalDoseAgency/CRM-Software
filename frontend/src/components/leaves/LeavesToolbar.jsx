import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Filter, Download, List, Calendar as CalIcon, User } from 'lucide-react';

/* ─── CUSTOM DATE RANGE DROPDOWN ─── */
const DateRangeDropdown = ({ dateRange, setDateRange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const ranges = ["Today", "Last 30 Days", "This Month", "Last Month", "Last 90 Days", "Last 6 Months", "Last 1 Year", "Custom Range"];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="date-range-container" ref={dropdownRef}>
      <div className="date-range-trigger" onClick={() => setIsOpen(!isOpen)}>
        <span className={dateRange ? "active-text" : "placeholder-text"}>
          {dateRange || "Select Date Range"}
        </span>
      </div>

      {isOpen && (
        <div className="date-range-menu">
          {ranges.map((range) => (
            <div 
              key={range}
              className={`date-range-item ${dateRange === range ? 'selected' : ''}`}
              onClick={() => { setDateRange(range); setIsOpen(false); }}
            >
              {range}
            </div>
          ))}
          <div className="date-range-item" onClick={() => { setDateRange(''); setIsOpen(false); }}>
            <em>Clear Filter</em>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── MAIN TOOLBAR COMPONENT ─── */
const LeavesToolbar = ({ 
  viewMode, setViewMode, 
  searchTerm, setSearchTerm, 
  dateRange, setDateRange,
  startDate, setStartDate,
  endDate, setEndDate,onAddClick
}) => {
  return (
    <div className="emp-toolbar">
      <div className="emp-tb-row" style={{ background: '#fff', padding: '12px 16px', borderRadius: '8px 8px 0 0', border: '1px solid var(--border)', borderBottom: 'none' }}>
        <div className="emp-tb-left" style={{ gap: '24px' }}>
          
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13.5px', color: 'var(--text-muted)' }}>
            <span style={{ fontWeight: 600 }}>Duration</span>
            <DateRangeDropdown dateRange={dateRange} setDateRange={setDateRange} />
            
            {/* 🌟 Reveal Start/End inputs if Custom Range is selected! */}
            {dateRange === 'Custom Range' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px' }}>
                <input type="date" className="emp-input" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ padding: '4px 8px' }} />
                <span>to</span>
                <input type="date" className="emp-input" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ padding: '4px 8px' }} />
              </div>
            )}
          </div>

          <div className="emp-search-wrap" style={{ marginLeft: '12px' }}>
            <Search size={14} />
            <input 
              type="text" placeholder="Start typing to search" className="emp-input" 
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '250px', background: '#f8fafc' }}
            />
          </div>

        </div>
      </div>

      <div className="emp-tb-row" style={{ background: '#fff', padding: '12px 16px', borderRadius: '0 0 8px 8px', border: '1px solid var(--border)' }}>
        <div className="emp-tb-left">
          <button className="emp-btn primary" onClick={onAddClick}><Plus size={16} /> New Leave</button>
          
        </div>
        <div className="emp-tb-right">
          <div className="view-toggles">
            <button className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`} onClick={() => setViewMode('table')}><List size={18} /></button>
            <button className={`view-toggle-btn ${viewMode === 'calendar' ? 'active' : ''}`} onClick={() => setViewMode('calendar')}><CalIcon size={18} /></button>
            <button className={`view-toggle-btn ${viewMode === 'user' ? 'active' : ''}`} onClick={() => setViewMode('user')}><User size={18} /></button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeavesToolbar;