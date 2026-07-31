import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { usePermissions } from "../../hooks/usePermissions";

const STATUS_META = {
  New: { bg: "#4e83b2", color: "#fff" },
  Pending: { bg: "#d4a03a", color: "#fff" },
  Closed: { bg: "#9a7dbd", color: "#fff" },
};

const PRIORITY_META = {
  Urgent: { bg: "#d4a03a", color: "#fff" },
  High: { bg: "#5b8ebc", color: "#fff" },
  Medium: { bg: "#a886c1", color: "#fff" },
  Low: { bg: "#6cb87b", color: "#fff" },
};

const CaseTable = ({ cases, loading, priorityFilter, setPriorityFilter, selected, setSelected, onRefresh }) => {
  const navigate = useNavigate();
  const { canManage } = usePermissions();
  
  // --- Header Priority Dropdown State ---
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);
  const priorityDropdownRef = useRef(null);

  // --- Inline Assigned User Dropdown State ---
  const [activeUserDropdown, setActiveUserDropdown] = useState(null); 
  const [accountUsers, setAccountUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const userDropdownRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (priorityDropdownRef.current && !priorityDropdownRef.current.contains(event.target)) {
        setShowPriorityDropdown(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setActiveUserDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeUserDropdown]);

  // Check logic handles all matching entries concurrently
  const allChecked = selected.size === cases.length && cases.length > 0;

  const toggleAll = () =>
    allChecked
      ? setSelected(new Set())
      : setSelected(new Set(cases.map((c) => c.id))); // Selects everything in the case list

  const toggleRow = (id) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };

  const priorityOptions = ["All", "Urgent", "High", "Medium", "Low"];

  const handleOpenUserDropdown = async (e, caseItem) => {
    e.stopPropagation();
    if (!canManage) return; // Only admin/hr can reassign — matches backend rule

    if (activeUserDropdown === caseItem.id) {
      setActiveUserDropdown(null);
      return;
    }
    
    setActiveUserDropdown(caseItem.id);

    if (caseItem.account_id) {
      setLoadingUsers(true);
      try {
        const token = localStorage.getItem("token"); 
        
        const response = await axios.get(
          `http://localhost:5000/api/users?account_id=${caseItem.account_id}`, 
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setAccountUsers(response.data);
      } catch (error) {
        console.error("Error fetching account users:", error);
      } finally {
        setLoadingUsers(false);
      }
    } else {
      setAccountUsers([]);
    }
  };

  const handleSelectUser = async (e, caseItem, selectedUser) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `http://localhost:5000/api/cases/${caseItem.id}`, 
        { assigned_user_id: selectedUser.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("Failed to update assigned user:", error);
    }
    setActiveUserDropdown(null); 
  };

  return (
    <div className="table-container" style={{ background: "#fff", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", height: "100%" }}>
      
      {/* 🌟 FIXED SCROLL CONTAINER: Maps all records with zero page slicing */}
      <div className="table-scroll" style={{ 
        overflowY: "scroll", 
        maxHeight: "calc(100vh - 320px)", 
        position: "relative",
        borderTopLeftRadius: "8px",
        borderTopRightRadius: "8px"
      }}>
        {loading ? (
          <div className="cd-loading" style={{ padding: "40px", textAlign: "center" }}>
            <div className="cd-spinner"></div>
            <p style={{ color: "#64748b", marginTop: "12px" }}>Loading cases...</p>
          </div>
        ) : (
          <table className="cases-table" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left", position: "sticky", top: 0, zIndex: 10 }}>
                <th className="col-check" style={{ padding: "14px 16px" }}>
                  <input type="checkbox" checked={allChecked} onChange={toggleAll} style={{ cursor: "pointer" }} />
                </th>
                <th style={{ padding: "14px 16px", color: "#64748b", fontWeight: "600", fontSize: "14px" }}>Name</th>
                <th style={{ padding: "14px 16px", color: "#64748b", fontWeight: "600", fontSize: "14px" }}>Number</th>
                <th style={{ padding: "14px 16px", color: "#64748b", fontWeight: "600", fontSize: "14px" }}>Status</th>
                
                {/* PRIORITY HEADER WITH DROPDOWN */}
                <th 
                  className="col-priority" 
                  style={{ position: "relative", cursor: "pointer", userSelect: "none", padding: "14px 16px", color: "#64748b", fontWeight: "600", fontSize: "14px" }}
                  ref={priorityDropdownRef}
                  onClick={() => setShowPriorityDropdown(!showPriorityDropdown)}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    Priority ▾
                  </div>

                  {showPriorityDropdown && (
                    <div 
                      className="priority-dropdown" 
                      style={{
                        position: "absolute", top: "100%", left: "0", marginTop: "8px",
                        background: "#fff", border: "1px solid #eee", borderRadius: "6px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)", zIndex: 100, minWidth: "120px", overflow: "hidden"
                      }}
                    >
                      {priorityOptions.map(p => (
                        <div 
                          key={p}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPriorityFilter(p);
                            setShowPriorityDropdown(false);
                          }}
                          style={{
                            padding: "10px 16px", fontSize: "13px",
                            fontWeight: priorityFilter === p ? "600" : "500",
                            color: priorityFilter === p ? "#8b2e21" : "#333",
                            background: priorityFilter === p ? "#f5eaea" : "transparent",
                            transition: "background 0.2s"
                          }}
                        >
                          {p}
                        </div>
                      ))}
                    </div>
                  )}
                </th>

                <th style={{ padding: "14px 16px", color: "#64748b", fontWeight: "600", fontSize: "14px" }}>Account</th>
                <th style={{ padding: "14px 16px", color: "#64748b", fontWeight: "600", fontSize: "14px" }}>Assigned user</th>
              </tr>
            </thead>

            <tbody>
              {cases.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", padding: "40px", color: "#94a3b8" }}>
                    No cases found.
                  </td>
                </tr>
              ) : (
                /* 🌟 MAP ALL 12 DIRECTLY TO BODY SO VERTICAL CSS SCROLL ACTIVATES */
                cases.map((caseItem) => (
                  <tr 
                    key={caseItem.id} 
                    className={selected.has(caseItem.id) ? "row-selected" : ""}
                    onClick={() => navigate(`/cases/${caseItem.id}`)}
                    style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer", background: selected.has(caseItem.id) ? "#f8fafc" : "transparent" }}
                  >
                    <td className="col-check" onClick={(e) => e.stopPropagation()} style={{ padding: "14px 16px" }}>
                      <input
                        type="checkbox"
                        checked={selected.has(caseItem.id)}
                        onChange={() => toggleRow(caseItem.id)}
                        style={{ cursor: "pointer" }}
                      />
                    </td>

                    <td className="col-name" style={{ padding: "14px 16px", fontWeight: "600", color: "#1e293b", fontSize: "14px" }}>
                      {caseItem.title}
                    </td>

                    <td className="col-number" style={{ padding: "14px 16px", color: "#475569", fontSize: "14px" }}>
                      {caseItem.number}
                    </td>

                    <td className="col-status" style={{ padding: "14px 16px" }}>
                      <span className="case-badge" style={{ padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", background: STATUS_META[caseItem.status]?.bg || "#ccc", color: STATUS_META[caseItem.status]?.color || "#fff" }}>
                        {caseItem.status}
                      </span>
                    </td>

                    <td className="col-priority" style={{ padding: "14px 16px" }}>
                      <span className="case-badge" style={{ padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", background: PRIORITY_META[caseItem.priority]?.bg || "#ccc", color: PRIORITY_META[caseItem.priority]?.color || "#fff" }}>
                        {caseItem.priority}
                      </span>
                    </td>

                    <td className="col-account" style={{ padding: "14px 16px", color: "#475569", fontSize: "14px" }}>
                      {caseItem.account_name}
                    </td>

                    <td 
                      className="col-user" 
                      style={{ position: "relative", padding: "14px 16px", fontSize: "14px", color: "#475569" }} 
                      ref={activeUserDropdown === caseItem.id ? userDropdownRef : null}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div 
                        style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: canManage ? "pointer" : "default", padding: "4px 8px", borderRadius: "4px", background: activeUserDropdown === caseItem.id ? "#f1f5f9" : "transparent" }}
                        onClick={(e) => handleOpenUserDropdown(e, caseItem)}
                      >
                        {caseItem.assigned_user || <span style={{ color: "#aaa" }}>Unassigned</span>}
                        {canManage && <span style={{ fontSize: "10px", color: "#666" }}>▾</span>}
                      </div>

                      {canManage && activeUserDropdown === caseItem.id && (
                        <div style={{
                          position: "absolute", top: "100%", right: "16px", marginTop: "4px",
                          background: "#fff", border: "1px solid #e8eaf0", borderRadius: "8px",
                          boxShadow: "0 6px 24px rgba(26,32,53,0.1)", zIndex: 999, minWidth: "160px",
                          padding: "4px 0"
                        }}>
                          {loadingUsers ? (
                            <div style={{ padding: "10px 16px", fontSize: "13px", color: "#8a94a6" }}>Loading users...</div>
                          ) : accountUsers.length === 0 ? (
                            <div style={{ padding: "10px 16px", fontSize: "13px", color: "#8a94a6" }}>No users available.</div>
                          ) : (
                            accountUsers.map((user) => (
                              <div 
                                key={user.id}
                                onClick={(e) => handleSelectUser(e, caseItem, user)}
                                style={{
                                  padding: "8px 16px", fontSize: "13px", fontWeight: "500",
                                  color: "#1a2035", cursor: "pointer", transition: "background 0.2s"
                                }}
                                onMouseEnter={(e) => e.target.style.background = "#f1f5f9"}
                                onMouseLeave={(e) => e.target.style.background = "transparent"}
                              >
                                {user.fullname || user.username}
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default CaseTable;