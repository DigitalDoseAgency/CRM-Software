import React, { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { getMyLeaves } from '../../api/employees'; 
// 🌟 1. Import your Modal (Adjust the path to where your modal is actually saved!)
import LeaveCreateModal from '../leaves/LeaveCreateModal'; 

const LeavesHistory = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // 🌟 2. Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filter States
  const [year, setYear] = useState('2026');
  const [type, setType] = useState('All');
  const [status, setStatus] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // 🌟 3. Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getMyLeaves(); 
      setLeaves(res.data || []);
    } catch (err) {
      console.error("Error fetching leaves:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter logic
  const filteredData = leaves.filter(item => {
    const matchesYear = year === 'All' || (item.date && item.date.includes(year));
    const matchesType = type === 'All' || item.leave_type === type;
    const matchesStatus = status === 'All' || item.status === status;
    const matchesSearch = !searchTerm || item.leave_type?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesYear && matchesType && matchesStatus && matchesSearch;
  });

  // Reset to page 1 if any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [year, type, status, searchTerm, entriesPerPage]);

  // 🌟 4. Pagination Math & Slicing
  const totalEntries = filteredData.length;
  const totalPages = Math.ceil(totalEntries / entriesPerPage);
  const indexOfLastEntry = currentPage * entriesPerPage;
  const indexOfFirstEntry = indexOfLastEntry - entriesPerPage;
  
  // This is the array we actually map over in the HTML below!
  const currentEntries = filteredData.slice(indexOfFirstEntry, indexOfLastEntry);

  return (
    <div className="leaves-history-wrap">
      
      {/* ─── MODAL COMPONENT ─── */}
      {/* Renders only when isModalOpen is true */}
      {isModalOpen && (
        <LeaveCreateModal 
          onClose={() => setIsModalOpen(false)} 
          // Pass fetchData so the table refreshes automatically after a new leave is created!
          onSuccess={() => {
            setIsModalOpen(false);
            fetchData();
          }} 
        />
      )}

      {/* ─── FILTER TOOLBAR ─── */}
      <div className="history-filters">
        <div className="filter-group">
          <label>Year</label>
          <select value={year} onChange={e => setYear(e.target.value)} className="history-select">
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="All">All</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Leave Type</label>
          <select value={type} onChange={e => setType(e.target.value)} className="history-select">
            <option value="All">All</option>
            <option value="Casual">Casual</option>
            <option value="Sick">Sick</option>
            <option value="Earned">Earned</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)} className="history-select">
            <option value="All">All</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="history-search-container">
           <div className="search-input-wrapper">
             <Search size={14} className="search-icon" />
             <input 
               type="text" 
               placeholder="Start typing to search" 
               value={searchTerm}
               onChange={e => setSearchTerm(e.target.value)}
             />
           </div>
        </div>
      </div>

      {/* ─── NEW LEAVE BUTTON ─── */}
      {/* 🌟 5. Button toggles the modal state to true */}
      <button className="new-leave-btn" onClick={() => setIsModalOpen(true)}>
        <Plus size={18} /> New Leave
      </button>

      {/* ─── TABLE AREA ─── */}
      <div className="history-table-card">
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th><input type="checkbox" /></th>
                <th>Employee</th>
                <th>Leave Date</th>
                <th>Duration</th>
                <th>Leave Status</th>
                <th>Leave Type</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="empty-cell">Loading data...</td></tr>
              ) : currentEntries.length > 0 ? (
                // 🌟 6. Map over currentEntries instead of filteredData
                currentEntries.map((l, i) => (
                  <tr key={i}>
                    <td><input type="checkbox" /></td>
                    <td>{l.employee_name}</td>
                    <td>{l.date}</td>
                    <td>{l.duration}</td>
                    <td><span className={`status-pill ${l.status.toLowerCase()}`}>{l.status}</span></td>
                    <td>{l.leave_type}</td>
                    <td>{l.paid ? 'Paid' : 'Unpaid'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="empty-cell">No data available in table</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ─── FULLY FUNCTIONAL PAGINATION FOOTER ─── */}
        <div className="table-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
          
          <div className="entries-info" style={{ color: '#64748b', fontSize: '14px' }}>
            Show 
            <select 
              className="entries-select" 
              value={entriesPerPage}
              onChange={(e) => setEntriesPerPage(Number(e.target.value))}
              style={{ margin: '0 8px', padding: '4px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select> 
            entries
          </div>

          <div className="pagination-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            <span style={{ fontSize: '13.5px', color: '#64748b' }}>
              Showing {totalEntries === 0 ? 0 : indexOfFirstEntry + 1} to {Math.min(indexOfLastEntry, totalEntries)} of {totalEntries} entries
            </span>
            
            <div className="page-btns" style={{ display: 'flex', border: '1px solid #cbd5e1', borderRadius: '4px', overflow: 'hidden' }}>
              <button 
                disabled={currentPage === 1 || totalEntries === 0}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                style={{ padding: '6px 12px', border: 'none', background: currentPage === 1 ? '#f1f5f9' : '#fff', color: '#475569', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', borderRight: '1px solid #cbd5e1' }}
              >
                Previous
              </button>
              <button 
                disabled={currentPage === totalPages || totalEntries === 0}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                style={{ padding: '6px 12px', border: 'none', background: currentPage === totalPages ? '#f1f5f9' : '#fff', color: '#475569', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}
              >
                Next
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LeavesHistory;