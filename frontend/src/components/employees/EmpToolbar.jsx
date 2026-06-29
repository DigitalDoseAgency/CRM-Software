import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Filter, Download, ChevronDown } from 'lucide-react';

const CustomEmpDropdown = ({ uniqueEmployees, filterName, setFilterName }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const dropdownRef = useRef(null);

  // Retrieve current user ID from localStorage
  const currentUserId = localStorage.getItem("userId");

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // FILTER LOGIC: Exclude 'client' roles
  const filteredOptions = uniqueEmployees.filter(emp => {
    const name = emp.name || emp.fullname || '';
    const isClient = (emp.role || '').toLowerCase() === 'client';
    return !isClient && name.toLowerCase().includes(menuSearch.toLowerCase());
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

            {filteredOptions.map((emp) => {
              const name = emp.name || emp.fullname;
              const isYou = emp.id === currentUserId;

              return (
                <div 
                  key={emp.id} 
                  className={`custom-dropdown-item ${filterName === name ? 'selected' : ''}`}
                  onClick={() => { setFilterName(name); setIsOpen(false); setMenuSearch(''); }}
                >
                  <div className="dropdown-avatar fallback">
                    {name ? name.substring(0, 2).toUpperCase() : "??"}
                  </div>
                  <span className="dropdown-name">{name}</span>
                  {isYou && <span className="dropdown-badge" style={{ fontSize: '10px', background: '#e2e8f0', padding: '2px 6px', borderRadius: '4px', marginLeft: '8px' }}>It's you</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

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