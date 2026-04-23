import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Filter, Download, ChevronDown } from 'lucide-react';

/* ─── CUSTOM EMPLOYEE DROPDOWN ─── */
const CustomEmpDropdown = ({ uniqueEmployees, filterName, setFilterName }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = uniqueEmployees.filter(emp => {
    const name = emp.name || emp.fullname || '';
    return name.toLowerCase().includes(menuSearch.toLowerCase());
  });

  return (
    <div className="custom-dropdown-container" ref={dropdownRef}>
      <div 
        className="custom-dropdown-trigger emp-input" 
        onClick={() => setIsOpen(!isOpen)}
        style={{ width: '220px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {filterName ? filterName : "All Employees"}
        </span>
        <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
      </div>

      {isOpen && (
        <div className="custom-dropdown-menu">
          <div className="custom-dropdown-search-wrap">
            <input 
              type="text" 
              className="custom-dropdown-search" 
              placeholder="Search..." 
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()} 
              autoFocus
            />
          </div>

          <div className="custom-dropdown-list">
            <div 
              className={`custom-dropdown-item ${filterName === '' ? 'selected' : ''}`}
              onClick={() => { setFilterName(''); setIsOpen(false); setMenuSearch(''); }}
            >
              All
            </div>

            {filteredOptions.map((emp, idx) => {
              const name = emp.name || emp.fullname;
              const getInitials = (n) => {
                if (!n) return "??";
                const parts = n.split(/\s+/);
                return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : n.substring(0, 2).toUpperCase();
              };

              // Simulated "Is You" logic 
              const isYou = emp.isYou || idx === 3; 

              return (
                <div 
                  key={emp.id || idx} 
                  className={`custom-dropdown-item ${filterName === name ? 'selected' : ''}`}
                  onClick={() => { setFilterName(name); setIsOpen(false); setMenuSearch(''); }}
                >
                  {emp.avatar ? (
                    <img src={emp.avatar} alt={name} className="dropdown-avatar" />
                  ) : (
                    <div className="dropdown-avatar fallback">
                      {getInitials(name)}
                    </div>
                  )}
                  <span className="dropdown-name">{name}</span>
                  {isYou && <span className="dropdown-badge">It's you</span>}
                </div>
              );
            })}

            {filteredOptions.length === 0 && (
              <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No employees found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


/* ─── MAIN TOOLBAR COMPONENT ─── */
const EmpToolbar = ({ onAddClick, searchTerm, setSearchTerm, filterName, setFilterName, uniqueEmployees }) => {
  return (
    <div className="emp-toolbar">
      <div className="emp-tb-row" style={{ background: '#fff', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
        <div className="emp-tb-left">
          
          <div className="emp-filter-group">
            <span>Employee:</span>
            <CustomEmpDropdown 
              uniqueEmployees={uniqueEmployees || []} 
              filterName={filterName} 
              setFilterName={setFilterName} 
            />
          </div>

          <div className="emp-search-wrap" style={{ marginLeft: '16px' }}>
            <Search size={14} />
            <input 
              type="text" 
              placeholder="Search by name..." 
              className="emp-input" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '250px' }}
            />
          </div>

        </div>
        <div className="emp-tb-right">
          <button className="emp-btn" style={{ border: 'none' }}><Filter size={14} /> Advanced Filters</button>
        </div>
      </div>

      
    </div>
  );
};

export default EmpToolbar;