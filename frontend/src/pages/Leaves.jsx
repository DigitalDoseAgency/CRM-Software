import React, { useState, useEffect } from 'react';
import { getLeaves, updateLeave, deleteLeave, createLeave } from '../api/leaves'; 

import LeavesToolbar from '../components/leaves/LeavesToolbar';
import LeavesTable from '../components/leaves/LeavesTable';
import LeavesCalendar from '../components/leaves/LeavesCalender'; 
import LeaveDetailsModal from '../components/leaves/LeaveDetailsModal'; 
import LeaveEditModal from '../components/leaves/LeaveEditModal'; 
import LeaveCreateModal from '../components/leaves/LeaveCreateModal';
import LeavesUserView from '../components/leaves/LeavesUserView';
import '../styles/leaves.css';

const CAN_MANAGE_ROLES = ["admin", "hr", "superadmin"];

const getCurrentRole = () =>
  (localStorage.getItem("role") || sessionStorage.getItem("role") || "").toLowerCase();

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

const LeavesPage = () => {
  const [leavesData, setLeavesData] = useState([]);
  const [loading, setLoading] = useState(true);

  const canManage = CAN_MANAGE_ROLES.includes(getCurrentRole());

  const [viewMode, setViewMode] = useState('table'); 
  const [searchTerm, setSearchTerm] = useState('');
  
  const [dateRange, setDateRange] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);

  const [viewingLeave, setViewingLeave] = useState(null);
  const [editingLeave, setEditingLeave] = useState(null);

  useEffect(() => {
    fetchLeaves();
  }, []);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const response = await getLeaves();
      setLeavesData(response.data);
    } catch (err) {
      console.error("Error fetching leaves:", err);
    } finally {
      setLoading(false);
    }
  };

  const parseDate = (dateStr) => {
    if (!dateStr) return new Date(0);
    const parts = dateStr.split('-');
    if (parts.length === 3) return new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`);
    return new Date(dateStr);
  };

  const filteredLeaves = leavesData.filter(leave => {
    const matchesSearch = !searchTerm || 
      leave.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      leave.type?.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesDate = true;
    if (dateRange && leave.date) {
      const lDate = parseDate(leave.date);
      const today = new Date();
      today.setHours(0,0,0,0);

      if (dateRange === 'Today') {
        matchesDate = lDate.getTime() === today.getTime();
      } else if (dateRange === 'Last 30 Days') {
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 30);
        matchesDate = lDate >= thirtyDaysAgo && lDate <= today;
      } else if (dateRange === 'This Month') {
        matchesDate = lDate.getMonth() === today.getMonth() && lDate.getFullYear() === today.getFullYear();
      } else if (dateRange === 'Last Month') {
        const lastMonth = new Date(today);
        lastMonth.setMonth(today.getMonth() - 1);
        matchesDate = lDate.getMonth() === lastMonth.getMonth() && lDate.getFullYear() === lastMonth.getFullYear();
      } else if (dateRange === 'Last 90 Days') {
        const ninetyDaysAgo = new Date(today);
        ninetyDaysAgo.setDate(today.getDate() - 90);
        matchesDate = lDate >= ninetyDaysAgo && lDate <= today;
      } else if (dateRange === 'Last 6 Months') {
        const sixMonthsAgo = new Date(today);
        sixMonthsAgo.setMonth(today.getMonth() - 6);
        matchesDate = lDate >= sixMonthsAgo && lDate <= today;
      } else if (dateRange === 'Last 1 Year') {
        const oneYearAgo = new Date(today);
        oneYearAgo.setFullYear(today.getFullYear() - 1);
        matchesDate = lDate >= oneYearAgo && lDate <= today;
      } else if (dateRange === 'Custom Range') {
        if (startDate && endDate) {
          const s = new Date(startDate);
          const e = new Date(endDate);
          e.setHours(23, 59, 59, 999);
          matchesDate = lDate >= s && lDate <= e;
        }
      }
    }

    return matchesSearch && matchesDate;
  });

  const handleCreateSave = async (newLeaveData) => {
    try {
      await createLeave(newLeaveData);
      setShowAddModal(false); 
      fetchLeaves(); 
    } catch (err) {
      console.error("Failed to create leave", err);
    }
  };
  const handleApprove = async (id) => {
    try { await updateLeave(id, { status: 'Approved' }); fetchLeaves(); } catch (err) { console.error(err); }
  };
  const handleReject = async (id) => {
    try { await updateLeave(id, { status: 'Rejected' }); fetchLeaves(); } catch (err) { console.error(err); }
  };
  const handleDelete = async (id) => {
    if(window.confirm("Are you sure you want to delete this leave?")) {
      try { await deleteLeave(id); fetchLeaves(); } catch (err) { console.error(err); }
    }
  };
  const handleEditSave = async (id, updatedData) => {
    try { await updateLeave(id, updatedData); setEditingLeave(null); fetchLeaves(); } catch (err) { console.error(err); }
  };

  return (
    <div className="leave-page">
      <div className="leave-header">
        <div className="leave-title">Leaves <span className="leave-breadcrumb">Home • Leaves</span></div>
      </div>

      <LeavesToolbar 
        viewMode={viewMode} setViewMode={setViewMode} 
        searchTerm={searchTerm} setSearchTerm={setSearchTerm}
        dateRange={dateRange} setDateRange={setDateRange}
        startDate={startDate} setStartDate={setStartDate}
        endDate={endDate} setEndDate={setEndDate}
        onAddClick={() => setShowAddModal(true)}
      />
      
      {loading ? (
        <PageLoader name="Leaves" />
      ) : (
        <>
          {viewMode === 'table' && (
            <LeavesTable 
              data={filteredLeaves} 
              canManage={canManage}
              onView={setViewingLeave} onEdit={setEditingLeave}
              onApprove={handleApprove} onReject={handleReject} onDelete={handleDelete}
            />
          )}
          {viewMode === 'calendar' && (
             <LeavesCalendar data={filteredLeaves} onLeaveClick={setViewingLeave} />
          )}
          {viewMode === 'user' && (
             <LeavesUserView />
          )}
        </>
      )}

      {viewingLeave && <LeaveDetailsModal leave={viewingLeave} onClose={() => setViewingLeave(null)} />}
      {editingLeave && <LeaveEditModal leave={editingLeave} onClose={() => setEditingLeave(null)} onSave={handleEditSave} />}
      {showAddModal && <LeaveCreateModal onClose={() => setShowAddModal(false)} onSave={handleCreateSave} />}
    </div>
  );
};

export default LeavesPage;