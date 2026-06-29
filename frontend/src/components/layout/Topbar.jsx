import { Search, Plus, Bell } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

const TopBar = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const debounceTimeout = useRef(null);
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

  const handleSearch = async (e) => {
    const value = e.target.value;
    setQuery(value);

    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);

    if (value.length >= 1) {
      debounceTimeout.current = setTimeout(async () => {
        try {
          const token = localStorage.getItem("token");
          const res = await axios.get(`http://127.0.0.1:5000/api/search?q=${value}`, {
            headers: { Authorization: "Bearer " + token }
          });
          setSearchResults(res.data);
        } catch (err) { setSearchResults([]); }
      }, 300);
    } else { 
      setSearchResults([]); 
    }
  };

  const getPath = (type, id) => {
    const mapping = { "Account": "/accounts", "Contact": "/contacts", "Meeting": "/meetings", "Task": "/tasks", "Case": "/cases" };
    return `${mapping[type]}/${id}`;
  };

  return (
    <header style={{ height: 65, width: "100%", background: "#fff", borderBottom: "1px solid #eef0f5", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 22, fontWeight: 700, color: "#2c3e50", margin: 0 }}>
        {path === "dashboard" || path === "" ? "Dashboard" : `Dashboard > ${pageName}`}
      </h1>

      <div style={{ display: "flex", alignItems: "center", gap: 12, position: "relative" }}>
        {/* Search */}
        <div style={{ display: "flex", alignItems: "center", background: "#f7f8fc", borderRadius: 10, border: "1px solid #eef0f5", overflow: "visible", width: searchOpen ? 280 : 44, transition: "width 0.25s ease", position: "relative", height: 44 }}>
          <button onClick={() => { setSearchOpen(!searchOpen); setSearchResults([]); }} style={iconBtn}><Search size={24} /></button>
          {searchOpen && (
            <input value={query} onChange={handleSearch} autoFocus placeholder="Search..." style={{ background: "transparent", border: "none", outline: "none", fontSize: 14, width: "100%", paddingRight: 15 }} />
          )}
          {searchResults.length > 0 && (
            <div style={{ position: "absolute", top: "52px", left: "0", background: "#fff", width: "280px", boxShadow: "0 8px 24px rgba(0,0,0,0.12)", borderRadius: "10px", zIndex: 1000, padding: "8px 0", border: "1px solid #eef0f5", overflow: "hidden" }}>
              {["Account", "Contact", "Meeting", "Task", "Case"].map((type) => {
                const filtered = searchResults.filter(r => r.type === type);
                if (filtered.length === 0) return null;
                return (
                  <div key={type}>
                    <div style={{ padding: "6px 16px", fontSize: "10px", fontWeight: "800", color: "#95a5a6", textTransform: "uppercase", background: "#f9fafb" }}>{type}s</div>
                    {filtered.map((item, index) => (
                      <div key={index} onClick={() => { setSearchResults([]); setSearchOpen(false); setQuery(""); navigate(getPath(item.type, item.id)); }} style={{ padding: "10px 16px", cursor: "pointer", fontSize: "13px", color: "#2c3e50" }}>
                        {item.name}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Create Menu */}
        <div ref={menuRef}>
          <button onClick={() => setShowCreateMenu(!showCreateMenu)} style={iconBtn}><Plus size={24} /></button>
          {showCreateMenu && (
            <div style={dropdownStyle}>
              <div style={{ padding: "8px 16px", fontWeight: "700", borderBottom: "1px solid #eee", fontSize: "12px", color: "#6b7280" }}>Create</div>
              {[
                { label: "Account", path: "/accounts?showModal=true" }, { label: "Contact", path: "/contacts/create" },
                { label: "Lead", path: "/leads/create" }, { label: "Opportunity", path: "/opportunities/create" },
                { label: "Meeting", path: "/meetings/create" }, { label: "Call", path: "/calls/create" },
                { label: "Task", path: "/tasks/create" }, { label: "Case", path: "/cases?showModal=true" }, { label: "Email", path: "/emails" }
              ].map((opt) => (
                <div key={opt.label} onClick={() => { setShowCreateMenu(false); navigate(opt.path); }} style={menuItemStyle}>{opt.label}</div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef}>
          <button onClick={() => setShowNotifications(!showNotifications)} style={{ ...iconBtn, position: "relative" }}>
            <Bell size={24} />
            <span style={{ position: "absolute", top: 10, right: 10, width: 9, height: 9, background: "#c0392b", borderRadius: "50%", border: "2px solid #fff" }} />
          </button>
          {showNotifications && (
            <div style={notifStyle}>
              <div style={{ padding: "10px 16px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#2c3e50" }}>Notifications</span>
                <button style={{ background: "none", border: "none", fontSize: "11px", color: "#3b82f6", cursor: "pointer" }}>Mark all read</button>
              </div>
              <div style={{ padding: "20px", textAlign: "center", color: "#95a5a6", fontSize: "13px" }}>No Data</div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const iconBtn = { width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: "#95a5a6", borderRadius: 10 };
const dropdownStyle = { position: "absolute", top: "55px", right: "60px", background: "#fff", borderRadius: "10px", boxShadow: "0 6px 20px rgba(0,0,0,0.15)", width: "160px", zIndex: 1000, padding: "8px 0", border: "1px solid #eef0f5" };
const menuItemStyle = { padding: "10px 16px", cursor: "pointer", fontSize: "14px", color: "#2c3e50" };
const notifStyle = { position: "absolute", top: "55px", right: "0", background: "#fff", borderRadius: "10px", boxShadow: "0 6px 20px rgba(0,0,0,0.15)", width: "300px", zIndex: 1000, border: "1px solid #eef0f5" };

export default TopBar;