import { Search, Plus, Bell, MoreVertical, Settings, UserCog, LogOut } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { QUICK_CREATE_REGISTRY, DEFAULT_QUICK_CREATE_LIST } from "../../config/navConfig";

const TopBar = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [quickCreateList, setQuickCreateList] = useState(DEFAULT_QUICK_CREATE_LIST);

  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);
  const debounceTimeout = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const path = location.pathname.replace("/", "");
  const pageName = path === "dashboard" || path === "" ? "Dashboard" : path.charAt(0).toUpperCase() + path.slice(1);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    axios.get("http://127.0.0.1:5000/api/auth/me", { headers: { Authorization: "Bearer " + token } })
      .then((res) => setCurrentUser(res.data))
      .catch(() => setCurrentUser({
        fullname: localStorage.getItem("username"),
        role: localStorage.getItem("role"),
      }));
    axios.get("http://127.0.0.1:5000/api/admin/app-settings", { headers: { Authorization: "Bearer " + token } })
      .then((res) => {
        if (res.data.quick_create_list) {
          try { setQuickCreateList(JSON.parse(res.data.quick_create_list)); } catch { /* keep default */ }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowCreateMenu(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false);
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

  const goToAdministration = () => { setShowUserMenu(false); navigate("/administration"); };
  const goToPreferences = () => { setShowUserMenu(false); navigate(`/users/${currentUser?.id || ""}/edit`); };
  const handleLogout = () => {
    setShowUserMenu(false);
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");
    navigate("/login");
  };

  const displayName = currentUser?.fullname || currentUser?.username || "User";
  const displayRole = currentUser?.role || "Member";

  const createMenuItems = quickCreateList
    .map((id) => QUICK_CREATE_REGISTRY[id])
    .filter(Boolean);

  return (
    <header style={{ height: 65, width: "100%", background: "var(--topbar-bg)", borderBottom: "1px solid var(--card-border)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", boxShadow: "0 2px 8px var(--shadow)" }}>
      <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
        {path === "dashboard" || path === "" ? "Dashboard" : `Dashboard > ${pageName}`}
      </h1>

      <div style={{ display: "flex", alignItems: "center", gap: 12, position: "relative" }}>
        {/* Search */}
        <div style={{ display: "flex", alignItems: "center", background: "var(--hover-bg)", borderRadius: 10, border: "1px solid var(--card-border)", overflow: "visible", width: searchOpen ? 280 : 44, transition: "width 0.25s ease", position: "relative", height: 44 }}>
          <button onClick={() => { setSearchOpen(!searchOpen); setSearchResults([]); }} style={iconBtn}><Search size={24} /></button>
          {searchOpen && (
            <input value={query} onChange={handleSearch} autoFocus placeholder="Search..." style={{ background: "transparent", border: "none", outline: "none", fontSize: 14, width: "100%", paddingRight: 15, color: "var(--text-primary)" }} />
          )}
          {searchResults.length > 0 && (
            <div style={{ position: "absolute", top: "52px", left: "0", background: "var(--card-bg)", width: "280px", boxShadow: "0 8px 24px var(--shadow)", borderRadius: "10px", zIndex: 1000, padding: "8px 0", border: "1px solid var(--card-border)", overflow: "hidden" }}>
              {["Account", "Contact", "Meeting", "Task", "Case"].map((type) => {
                const filtered = searchResults.filter(r => r.type === type);
                if (filtered.length === 0) return null;
                return (
                  <div key={type}>
                    <div style={{ padding: "6px 16px", fontSize: "10px", fontWeight: "800", color: "var(--text-secondary)", textTransform: "uppercase", background: "var(--hover-bg)" }}>{type}s</div>
                    {filtered.map((item, index) => (
                      <div key={index} onClick={() => { setSearchResults([]); setSearchOpen(false); setQuery(""); navigate(getPath(item.type, item.id)); }} style={{ padding: "10px 16px", cursor: "pointer", fontSize: "13px", color: "var(--text-primary)" }}>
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
              <div style={{ padding: "8px 16px", fontWeight: "700", borderBottom: "1px solid var(--divider)", fontSize: "12px", color: "var(--text-tertiary)" }}>Create</div>
              {createMenuItems.map((opt) => (
                <div key={opt.label} onClick={() => { setShowCreateMenu(false); navigate(opt.path); }} style={menuItemStyle}>{opt.label}</div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef}>
          <button onClick={() => setShowNotifications(!showNotifications)} style={{ ...iconBtn, position: "relative" }}>
            <Bell size={24} />
            <span style={{ position: "absolute", top: 10, right: 10, width: 9, height: 9, background: "#c0392b", borderRadius: "50%", border: "2px solid var(--topbar-bg)" }} />
          </button>
          {showNotifications && (
            <div style={notifStyle}>
              <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--divider)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)" }}>Notifications</span>
                <button style={{ background: "none", border: "none", fontSize: "11px", color: "#3b82f6", cursor: "pointer" }}>Mark all read</button>
              </div>
              <div style={{ padding: "20px", textAlign: "center", color: "var(--text-secondary)", fontSize: "13px" }}>No Data</div>
            </div>
          )}
        </div>

        {/* User / Settings Menu */}
        <div ref={userMenuRef}>
          <button onClick={() => setShowUserMenu(!showUserMenu)} style={iconBtn}><MoreVertical size={22} /></button>
          {showUserMenu && (
            <div style={userMenuStyle}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--divider)" }}>
                <div style={{ width: 34, height: 34, borderRadius: 9, background: "linear-gradient(145deg, #c0392b, #7b1d13)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 800, flexShrink: 0 }}>
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{displayName}</div>
                  <div style={{ fontSize: 11, color: "var(--text-secondary)", textTransform: "capitalize" }}>{displayRole}</div>
                </div>
              </div>
              <div onClick={goToAdministration} style={menuItemStyle}>
                <Settings size={15} style={{ marginRight: 10, color: "var(--text-tertiary)" }} /> Administration
              </div>
              <div onClick={goToPreferences} style={menuItemStyle}>
                <UserCog size={15} style={{ marginRight: 10, color: "var(--text-tertiary)" }} /> Preferences
              </div>
              <div style={{ height: 1, background: "var(--divider)", margin: "4px 0" }} />
              <div onClick={handleLogout} style={{ ...menuItemStyle, color: "#c0392b" }}>
                <LogOut size={15} style={{ marginRight: 10 }} /> Log Out
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const iconBtn = { width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)", borderRadius: 10 };
const dropdownStyle = { position: "absolute", top: "55px", right: "60px", background: "var(--card-bg)", borderRadius: "10px", boxShadow: "0 6px 20px var(--shadow)", width: "160px", zIndex: 1000, padding: "8px 0", border: "1px solid var(--card-border)" };
const menuItemStyle = { padding: "10px 16px", cursor: "pointer", fontSize: "14px", color: "var(--text-primary)", display: "flex", alignItems: "center" };
const notifStyle = { position: "absolute", top: "55px", right: "0", background: "var(--card-bg)", borderRadius: "10px", boxShadow: "0 6px 20px var(--shadow)", width: "300px", zIndex: 1000, border: "1px solid var(--card-border)" };
const userMenuStyle = { position: "absolute", top: "55px", right: "0", background: "var(--card-bg)", borderRadius: "10px", boxShadow: "0 6px 20px var(--shadow)", width: "210px", zIndex: 1000, padding: "6px 0", border: "1px solid var(--card-border)" };

export default TopBar;