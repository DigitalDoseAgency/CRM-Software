import React from 'react';
import { usePermissions } from "../../hooks/usePermissions";

const CasesToolbar = ({ search, onSearch, onAdd, onDelete, selectedCount }) => {
  const { canManage } = usePermissions();

  return (
    <div className="cases-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0' }}>
      
      {/* Left Side: Search Box */}
      <div className="search-wrapper" style={{ position: 'relative', width: '400px' }}>
        <svg 
          style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} 
          width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          className="search-box"
          placeholder="Search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 12px 8px 40px',
            borderRadius: '10px',
            border: '1px solid #eee',
            fontSize: '14px',
            outline: 'none',
            boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
          }}
        />
      </div>

      {/* Right Side: Actions */}
      <div className="toolbar-right" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        
        {/* Delete Button - Only shown or enabled when items are selected */}
        {canManage && (
          <button 
            className="delete-btn" 
            onClick={onDelete}
            disabled={selectedCount === 0}
            style={{
              padding: '8px 24px',
              backgroundColor: '#fff',
              color: '#8b2e21',
              border: '1px solid #8b2e21',
              borderRadius: '6px',
              cursor: selectedCount === 0 ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              opacity: selectedCount === 0 ? 0.5 : 1
            }}
          >
            Delete
          </button>
        )}

        {/* New Case Button */}
        {canManage && (
          <button 
            className="add-btn" 
            onClick={onAdd}
            style={{
              padding: '8px 24px',
              backgroundColor: '#8b2e21',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            New Case
          </button>
        )}
      </div>
    </div>
  );
};

export default CasesToolbar;