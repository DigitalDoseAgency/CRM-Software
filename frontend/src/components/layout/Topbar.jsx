import { Search, Plus, Bell } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const TopBar = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const path = location.pathname.replace("/", "");
  const pageName = path === "dashboard" || path === "" ? "Dashboard" : path.charAt(0).toUpperCase() + path.slice(1);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowCreateMenu(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const menuOptions = [
    { label: "Account", path: "/accounts?showModal=true" },
    { label: "Contact", path: "/contacts/create" },
    { label: "Lead", path: "/leads/create" },
    { label: "Opportunity", path: "/opportunities/create" },
    { label: "Meeting", path: "/meetings/create" },
    { label: "Call", path: "/calls/create" },
    { label: "Task", path: "/tasks/create" },
    { label: "Case", path: "/cases?showModal=true" },
    { label: "Email", path: "/emails" }
  ];

  return (
    <header style={{
      height: 60, width: "100%", boxSizing: "border-box", background: "#fff",
      borderBottom: "1px solid #eef0f5", display: "flex", alignItems: "center",
      justifyContent: "space-between", padding: "0 24px", flexShrink: 0,
      boxShadow: "0 2px 8px rgba(0,0,0,0.04)", gap: 16,
    }}>
      <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 22, fontWeight: 700, color: "#2c3e50", margin: 0 }}>
        {path === "dashboard" || path === "" ? "Dashboard" : `Dashboard > ${pageName}`}
      </h1>

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, position: "relative" }}>
        {/* Search */}
        <div style={{ display: "flex", alignItems: "center", background: "#f7f8fc", borderRadius: 8, border: "1px solid #eef0f5", overflow: "hidden", width: searchOpen ? 220 : 36, transition: "width 0.25s ease" }}>
          <button onClick={() => setSearchOpen(!searchOpen)} style={iconBtn}><Search size={16} /></button>
          {searchOpen && <input value={query} onChange={(e) => setQuery(e.target.value)} autoFocus placeholder="Search..." style={{ background: "transparent", border: "none", outline: "none", fontSize: 13, color: "#2c3e50", width: "100%", paddingRight: 10, fontFamily: "'Nunito', sans-serif" }} />}
        </div>

        {/* Create Menu */}
        <div ref={menuRef}>
          <button onClick={() => setShowCreateMenu(!showCreateMenu)} style={iconBtn}><Plus size={16} /></button>
          {showCreateMenu && (
            <div style={dropdownStyle}>
              <div style={{ padding: "8px 16px", fontWeight: "700", borderBottom: "1px solid #eee", fontSize: "12px", color: "#6b7280" }}>Create</div>
              {menuOptions.map((opt) => (
                <div key={opt.label} onClick={() => { setShowCreateMenu(false); navigate(opt.path); }} style={menuItemStyle}>{opt.label}</div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef}>
          <button onClick={() => setShowNotifications(!showNotifications)} style={{ ...iconBtn, position: "relative" }}>
            <Bell size={16} />
            <span style={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, background: "#c0392b", borderRadius: "50%", border: "2px solid #fff" }} />
          </button>
          {showNotifications && (
            <div style={notifStyle}>
              <div style={{ padding: "10px 16px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#2c3e50" }}>Notifications</span>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button style={{ background: "none", border: "none", fontSize: "11px", color: "#3b82f6", cursor: "pointer" }}>View List</button>
                  <button style={{ background: "none", border: "none", fontSize: "11px", color: "#3b82f6", cursor: "pointer" }}>Mark all read</button>
                </div>
              </div>
              <div style={{ padding: "20px", textAlign: "center", color: "#95a5a6", fontSize: "13px" }}>No Data</div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const iconBtn = { width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: "#95a5a6", borderRadius: 8, transition: "all 0.2s ease" };
const dropdownStyle = { position: "absolute", top: "45px", right: "45px", background: "#fff", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.15)", width: "160px", zIndex: 1000, padding: "8px 0", border: "1px solid #eef0f5" };
const menuItemStyle = { padding: "8px 16px", cursor: "pointer", fontSize: "14px", color: "#2c3e50", transition: "background 0.2s" };
const notifStyle = { position: "absolute", top: "45px", right: "0", background: "#fff", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.15)", width: "300px", zIndex: 1000, border: "1px solid #eef0f5" };

export default TopBar;