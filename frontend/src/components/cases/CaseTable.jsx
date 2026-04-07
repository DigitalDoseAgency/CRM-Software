import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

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

const CaseTable = ({ cases, loading, priorityFilter, setPriorityFilter, selected, setSelected,onRefresh }) => {
  const navigate = useNavigate();
  
  
  // --- Header Priority Dropdown State ---
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);
  const priorityDropdownRef = useRef(null);

  // --- NEW: Inline Assigned User Dropdown State ---
  const [activeUserDropdown, setActiveUserDropdown] = useState(null); 
  
  // Stores the case.id currently being edited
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
  }, []);

  const allChecked = selected.size === cases.length && cases.length > 0;

  const toggleAll = () =>
    allChecked
      ? setSelected(new Set())
      : setSelected(new Set(cases.map((c) => c.id)));

  const toggleRow = (id) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };

  const priorityOptions = ["All", "Urgent", "High", "Medium", "Low"];

  const handleOpenUserDropdown = async (e, caseItem) => {
    e.stopPropagation(); // Stop row click navigation
    
    // Toggle close if already open
    if (activeUserDropdown === caseItem.id) {
      setActiveUserDropdown(null);
      return;
    }
    
    setActiveUserDropdown(caseItem.id);

    // If the case has an account, fetch its assigned users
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
      
      // Refresh the table data
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("Failed to update assigned user:", error);
    }
    setActiveUserDropdown(null); 
  };

  return (
    <div className="table-container">
      {/* Ensure overflow is visible if EITHER dropdown is open so they don't get cut off */}
      <div className="table-scroll" style={{ overflow: (showPriorityDropdown || activeUserDropdown) ? 'visible' : 'auto' }}>
        {loading ? (
          <div className="cd-loading"><div className="cd-spinner"></div>
      <p>Loading cases...</p>
      </div>
        ) : (
          <table className="cases-table">
            <thead>
              <tr>
                <th className="col-check">
                  <input type="checkbox" checked={allChecked} onChange={toggleAll} />
                </th>
                <th>Name</th>
                <th>Number </th>
                <th>Status</th>
                
                {/* PRIORITY HEADER WITH DROPDOWN */}
                <th 
                  className="col-priority" 
                  style={{ position: "relative", cursor: "pointer", userSelect: "none" }}
                  ref={priorityDropdownRef}
                  onClick={() => setShowPriorityDropdown(!showPriorityDropdown)}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    Priority 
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
                          onMouseEnter={(e) => e.target.style.background = priorityFilter === p ? "#f5eaea" : "#f9f9f9"}
                          onMouseLeave={(e) => e.target.style.background = priorityFilter === p ? "#f5eaea" : "transparent"}
                        >
                          {p}
                        </div>
                      ))}
                    </div>
                  )}
                </th>

                <th>Account</th>
                <th>Assigned user</th>
              </tr>
            </thead>

            <tbody>
              {cases.map((caseItem) => (
                <tr 
                  key={caseItem.id} 
                  className={selected.has(caseItem.id) ? "row-selected" : ""}
                  onClick={() => navigate(`/cases/${caseItem.id}`)}
                >
                  <td className="col-check" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.has(caseItem.id)}
                      onChange={() => toggleRow(caseItem.id)}
                    />
                  </td>

                  <td className="col-name" style={{ fontWeight: "600" }}>
                    {caseItem.title}
                  </td>

                  <td className="col-number">{caseItem.number}</td>

                  <td className="col-status">
                    <span className="case-badge" style={{ background: STATUS_META[caseItem.status]?.bg || "#ccc", color: STATUS_META[caseItem.status]?.color || "#fff" }}>
                      {caseItem.status}
                    </span>
                  </td>

                  <td className="col-priority">
                    <span className="case-badge" style={{ background: PRIORITY_META[caseItem.priority]?.bg || "#ccc", color: PRIORITY_META[caseItem.priority]?.color || "#fff" }}>
                      {caseItem.priority}
                    </span>
                  </td>

                  <td className="col-account">{caseItem.account_name}</td>

                  {/* INLINE ASSIGNED USER DROPDOWN CELL */}
                  <td 
                    className="col-user" 
                    style={{ position: "relative" }} 
                    ref={activeUserDropdown === caseItem.id ? userDropdownRef : null}
                  >
                    <div 
                      style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer", padding: "4px" }}
                      onClick={(e) => handleOpenUserDropdown(e, caseItem)}
                    >
                      {caseItem.assigned_user || <span style={{ color: "#aaa" }}>Unassigned</span>}
                      <span style={{ fontSize: "10px", color: "#666" }}>⌵</span>
                    </div>

                    {/* Pop-out Menu */}
                    {activeUserDropdown === caseItem.id && (
                      <div style={{
                        position: "absolute", top: "100%", right: "0", marginTop: "4px",
                        background: "#fff", border: "1px solid #e8eaf0", borderRadius: "8px",
                        boxShadow: "0 6px 24px rgba(26,32,53,0.1)", zIndex: 999, minWidth: "160px",
                        padding: "4px 0"
                      }}>
                        {loadingUsers ? (
                          <div style={{ padding: "10px 16px", fontSize: "12px", color: "#8a94a6" }}>Loading users...</div>
                        ) : accountUsers.length === 0 ? (
                          <div style={{ padding: "10px 16px", fontSize: "12px", color: "#8a94a6" }}>No users available.</div>
                        ) : (
                          accountUsers.map((user) => (
                            <div 
                              key={user.id}
                              onClick={(e) => handleSelectUser(e, caseItem, user)}
                              style={{
                                padding: "8px 16px", fontSize: "13px", fontWeight: "500",
                                color: "#1a2035", cursor: "pointer", transition: "background 0.2s"
                              }}
                              onMouseEnter={(e) => e.target.style.background = "#f5eaea"}
                              onMouseLeave={(e) => e.target.style.background = "transparent"}
                            >
                              {user.name}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default CaseTable;