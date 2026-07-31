import React, { useEffect, useState, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Users, Megaphone, ListChecks, BarChart3, FolderKanban, ClipboardList,
  Building2, Zap, FileText, ShoppingBag, ChevronRight, DollarSign,
  MoreHorizontal, PanelLeftClose, PanelLeftOpen, Settings, Award, CalendarDays
} from "lucide-react";
import { NAV_REGISTRY, DEFAULT_NAV_TAB_LIST } from "../../config/navConfig";

// "More" panel items are still static — they're the long tail of
// less-frequently-used pages and aren't part of the drag/reorder
// editor in Settings > User Interface > Navbar (yet).
const moreSections = [
  { title: "Marketing", items: [{ label: "Campaigns", icon: Megaphone, color: "#f97316", bg: "#fff7ed" }, { label: "Sales Target", icon: ListChecks, color: "#8b5cf6", bg: "#f5f3ff" }] },
  { title: "Analytics", items: [{ label: "Reports", icon: BarChart3, color: "#3b82f6", bg: "#eff6ff" }] },
  { title: "Project Management", items: [{ label: "Projects", icon: FolderKanban, color: "#10b981", bg: "#ecfdf5" }, { label: "Project Tasks", icon: ClipboardList, color: "#14b8a6", bg: "#f0fdfa" }] },
  { title: "Organization", items: [{ label: "Organization", icon: Building2, color: "#6366f1", bg: "#eef2ff", children: [{ label: "Users", icon: Users }, { label: "Teams", icon: Users }] }, { label: "Automation", icon: Zap, color: "#f59e0b", bg: "#fffbeb", children: [{ label: "Stream", icon: BarChart3 }, { label: "Global Stream", icon: BarChart3 }, { label: "Working Time Calendars", icon: CalendarDays }] }] },
  { title: "Business", items: [{ label: "Documents", icon: FileText, color: "#ec4899", bg: "#fdf2f8" }, { label: "Sales & Purchases", icon: ShoppingBag, color: "#06b6d4", bg: "#ecfeff", children: [
    { label: "Quotes", icon: FileText },
    { label: "Invoices", icon: DollarSign },
  ] }] },
];

// HR items stay as a static children set on the "hr" registry entry
// (icons kept generic like the original file did).
const hrChildren = [
  { label: "Employees",    path: "/hr/employees",    icon: Users },
  { label: "Leaves",       path: "/hr/leaves",       icon: Users },
  { label: "Shift Roster", path: "/hr/shift-roster", icon: Users },
  { label: "Attendance",   path: "/hr/attendance",   icon: Users },
  { label: "Holiday",      path: "/hr/holiday",      icon: Users },
  { label: "Designation",  path: "/hr/designations", icon: Users },
  { label: "Appreciation", path: "/hr/appreciations", icon: Award },
  { label: "Performance",  path: "/hr/performance",  icon: Users },
  { label: "Payroll",      path: "/hr/payroll",      icon: Users },
  { label: "Recruits",     path: "/recruitment",     icon: Users },
];

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  .sb * { box-sizing: border-box; margin: 0; padding: 0; }
  .sb { --red: #c0392b; --red-d: #a93226; --red-bg: rgba(192,57,43,0.08); --red-ring: rgba(192,57,43,0.25); --border: #eef0f8; --border-md: #e4e7f2; --bg: #ffffff; --surface: #f6f8ff; --surface2: #eef1fb; --txt-1: #0a0f1e; --txt-2: #374151; --txt-3: #6b7280; font-family: 'Inter', sans-serif; width: 232px; min-width: 232px; height: 100vh; background: var(--bg); border-right: 1.5px solid var(--border-md); display: flex; flex-direction: column; position: relative; overflow: hidden; transition: width .3s cubic-bezier(.4,0,.2,1), min-width .3s cubic-bezier(.4,0,.2,1); box-shadow: 3px 0 20px rgba(10,15,30,0.06); }
  .sb.col { width: 68px; min-width: 68px; }
  .sb::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, #c0392b 0%, #e05a4a 55%, #f8b4a8 100%); z-index: 10; }
  .sb-logo { display: flex; align-items: center; gap: 12px; padding: 20px 16px 16px; border-bottom: 1.5px solid var(--border); flex-shrink: 0; }
  .sb-mark { width: 38px; height: 38px; min-width: 38px; border-radius: 11px; background: linear-gradient(145deg, #c0392b 0%, #7b1d13 100%); display: flex; align-items: center; justify-content: center; box-shadow: 0 5px 15px rgba(192,57,43,0.45), inset 0 1px 0 rgba(255,255,255,0.18); position: relative; overflow: hidden; flex-shrink: 0; }
  .sb-mark::after { content: ''; position: absolute; top: -10px; right: -10px; width: 28px; height: 28px; border-radius: 50%; background: rgba(255,255,255,0.1); }
  .sb-mark-letter { font-size: 18px; font-weight: 900; color: #fff; letter-spacing: -.5px; position: relative; z-index: 1; font-family: 'Inter', sans-serif; }
  .sb-brand-col { display: flex; flex-direction: column; overflow: hidden; transition: opacity .2s, width .3s; }
  .col .sb-brand-col { opacity: 0; width: 0; pointer-events: none; }
  .sb-brand { font-size: 15px; font-weight: 800; color: var(--txt-1); letter-spacing: -.5px; white-space: nowrap; line-height: 1.15; }
  .sb-brand em { font-style: normal; color: var(--red); }
  .sb-sub { font-size: 9px; font-weight: 700; color: var(--txt-3); letter-spacing: 1.2px; text-transform: uppercase; margin-top: 3px; }
  .sb-nav { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 6px 0 4px; scrollbar-width: none; }
  .sb-nav::-webkit-scrollbar { display: none; }
  .sb-sec-lbl { font-size: 9px; font-weight: 800; letter-spacing: 1.6px; text-transform: uppercase; color: var(--txt-2); padding: 16px 16px 4px; white-space: nowrap; transition: opacity .15s; display: flex; align-items: center; gap: 8px; }
  .sb-sec-lbl::after { content: ''; flex: 1; height: 1px; background: var(--border); }
  .col .sb-sec-lbl { opacity: 0; }
  .sb-hr { height: 1px; background: var(--border); margin: 4px 14px; }
  .sb-row { padding: 1.5px 8px; position: relative; }
  .sb-a { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; cursor: pointer; font-size: 13px; font-weight: 600; line-height: 1; color: var(--txt-1); text-decoration: none; transition: all .15s ease; white-space: nowrap; overflow: hidden; position: relative; }
  .sb-a:hover { background: var(--surface); color: var(--txt-1); }
  .sb-a.act { background: var(--red-bg); color: var(--red); font-weight: 700; }
  .sb-a.act::before { content: ''; position: absolute; left: 0; top: 50%; transform: translateY(-50%); width: 3px; height: 22px; background: linear-gradient(180deg, #c0392b, #e05a4a); border-radius: 0 3px 3px 0; }
  .sb-icon-box { width: 32px; height: 32px; min-width: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center; transition: all .15s ease; flex-shrink: 0; }
  .sb-a:not(.act) .sb-icon-box { background: var(--surface2); }
  .sb-a:hover:not(.act) .sb-icon-box { background: #fff; box-shadow: 0 2px 8px rgba(10,15,30,0.1); }
  .sb-a.act .sb-icon-box { background: var(--red); box-shadow: 0 4px 12px rgba(192,57,43,0.4); }
  .sb-a.act .sb-icon-box svg { color: #fff !important; }
  .sb-lbl { flex: 1; font-size: 13px; font-weight: 600; transition: opacity .14s; }
  .col .sb-lbl { opacity: 0; width: 0; overflow: hidden; }
  .sb-tip { display: none; position: absolute; left: calc(100% + 10px); top: 50%; transform: translateY(-50%); background: var(--txt-1); color: #fff; font-family: 'Inter', sans-serif; font-size: 11.5px; font-weight: 600; padding: 5px 12px; border-radius: 8px; white-space: nowrap; pointer-events: none; z-index: 400; box-shadow: 0 6px 20px rgba(0,0,0,0.2); }
  .sb-tip::before { content: ''; position: absolute; right: 100%; top: 50%; transform: translateY(-50%); border: 5px solid transparent; border-right-color: var(--txt-1); }
  .col .sb-row:hover .sb-tip { display: block; }
  .sb-tog { position: absolute; top: 50%; right: -11px; transform: translateY(-50%); width: 22px; height: 22px; border-radius: 50%; background: var(--bg); border: 1.5px solid var(--border-md); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--txt-3); box-shadow: 0 2px 10px rgba(10,15,30,0.1); transition: all .2s; z-index: 30; }
  .sb-tog:hover { color: var(--red); border-color: var(--red-ring); box-shadow: 0 4px 14px rgba(192,57,43,0.2); transform: translateY(-50%) scale(1.12); }
  .sb-more-btn { display: flex; align-items: center; gap: 10px; padding: 11px 18px; border: none; border-top: 1.5px solid var(--border); background: transparent; cursor: pointer; width: 100%; font-family: 'Inter', sans-serif; font-size: 12.5px; font-weight: 700; color: var(--txt-2); transition: all .15s; flex-shrink: 0; white-space: nowrap; overflow: hidden; }
  .sb-more-btn:hover { background: var(--surface); color: var(--txt-1); }
  .sb-more-txt { transition: opacity .14s; }
  .col .sb-more-txt { opacity: 0; width: 0; overflow: hidden; }
  .sb-user { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-top: 1.5px solid var(--border); background: var(--surface); flex-shrink: 0; overflow: hidden; cursor: pointer; transition: background .15s; }
  .sb-user:hover { background: #e4e7f2; }
  .sb-user-av { width: 36px; height: 36px; min-width: 36px; border-radius: 10px; background: linear-gradient(145deg, #c0392b, #7b1d13); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; color: #fff; box-shadow: 0 4px 12px rgba(192,57,43,0.35); flex-shrink: 0; }
  .sb-user-info { flex: 1; min-width: 0; transition: opacity .15s; }
  .col .sb-user-info { opacity: 0; width: 0; overflow: hidden; }
  .sb-user-name { font-size: 12.5px; font-weight: 700; color: var(--txt-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sb-user-role { font-size: 10.5px; font-weight: 600; color: var(--txt-2); margin-top: 2px; text-transform: capitalize; }
  .sb-user-settings { width: 28px; height: 28px; border-radius: 8px; border: none; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--txt-3); transition: all .14s; flex-shrink: 0; }
  .sb-user-settings:hover { background: var(--border-md); color: var(--txt-1); }
  .col .sb-user-settings { display: none; }
  .more-panel { position: fixed; bottom: 58px; width: 264px; background: #fff; border: 1.5px solid #e4e7f2; border-radius: 16px; box-shadow: 0 20px 60px rgba(10,15,30,0.15), 0 6px 20px rgba(10,15,30,0.08); z-index: 500; padding: 8px 0; max-height: 72vh; overflow-y: auto; animation: mpIn .22s cubic-bezier(.34,1.56,.64,1) both; }
  @keyframes mpIn { from { opacity: 0; transform: translateY(14px) scale(.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
  .more-panel::-webkit-scrollbar { width: 3px; }
  .more-panel::-webkit-scrollbar-thumb { background: #e4e7f2; border-radius: 4px; }
  .more-sec-title { font-size: 9px; font-weight: 800; letter-spacing: 1.6px; text-transform: uppercase; color: var(--txt-2); padding: 12px 16px 4px; display: flex; align-items: center; gap: 8px; }
  .more-sec-title::after { content: ''; flex: 1; height: 1px; background: #eef0f8; }
  .more-hr { height: 1px; background: #eef0f8; margin: 5px 12px; }
  .more-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 14px; border: none; background: transparent; font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 600; color: var(--txt-1); cursor: pointer; text-align: left; transition: all .14s; white-space: nowrap; }
  .more-item:hover { background: #f6f8ff; color: #0a0f1e; }
  .more-ic { width: 30px; height: 30px; min-width: 30px; border-radius: 9px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .more-chv { margin-left: auto; color: var(--txt-3); transition: transform .2s; flex-shrink: 0; }
  .more-chv.open { transform: rotate(90deg); }
  .more-sub { max-height: 0; overflow: hidden; transition: max-height .22s cubic-bezier(.4,0,.2,1); }
  .more-sub.open { max-height: 400px; }
  .more-sub-item { display: flex; align-items: center; gap: 9px; width: 100%; padding: 7px 14px 7px 46px; border: none; background: transparent; font-family: 'Inter', sans-serif; font-size: 12px; font-weight: 600; color: var(--txt-2); cursor: pointer; text-align: left; transition: background .14s, color .14s; white-space: nowrap; }
  .more-sub-item:hover { background: #f6f8ff; color: var(--txt-1); }
  .col .more-sub, .col .more-chv { opacity: 0; pointer-events: none; }
`;

// Top-level item labels within moreSections that are admin/HR only in
// their entirety. "Sales & Purchases" covers every entity under it
// (Products, Quotes, Invoices, Suppliers, Payments, Warehouses, etc.) -
// keep this in sync with the blueprint-wide gate in routes/sales_purchases.py.
const ADMIN_ONLY_PARENT_LABELS = new Set(["Sales & Purchases"]);

const MorePanel = ({ onClose, collapsed, role }) => {
  const [openSub, setOpenSub] = useState(null);
  const navigate = useNavigate();
  const canManage = ["admin", "hr", "superadmin"].includes(String(role || "").toLowerCase());

  const visibleSections = moreSections
    .map((sec) => ({
      ...sec,
      items: canManage
        ? sec.items
        : sec.items.filter((item) => !ADMIN_ONLY_PARENT_LABELS.has(item.label)),
    }))
    .filter((sec) => sec.items.length > 0);
  const ref = useRef();
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);
  const handleItemClick = (label) => {
    const routes = { "Users": "/users", "Teams": "/teams", "Reports": "/reports", "Projects": "/projects", "Project Tasks": "/project-tasks", "Campaigns": "/campaigns", "Sales Target": "/sales-targets", "Documents": "/documents", "Sales & Purchases": "/sales", "Products": "/sales/products", "Quotes": "/sales/quotes", "Sales Orders": "/sales/sales-orders", "Invoices": "/sales/invoices", "Delivery Orders": "/sales/delivery-orders", "Return Orders": "/sales/return-orders", "Credit Notes": "/sales/credit-notes", "Suppliers": "/sales/suppliers", "Purchase Orders": "/sales/purchase-orders", "Receipt Orders": "/sales/receipt-orders", "Bills": "/sales/bills", "Bill Credits": "/sales/bill-credits", "Payments": "/sales/payments", "Payment Requests": "/sales/payment-requests", "Subscriptions": "/sales/subscriptions", "Transfer Orders": "/sales/transfer-orders", "Inventory Adjustments": "/sales/inventory-adjustments", "Warehouses": "/sales/warehouses", "Inventory Numbers": "/sales/inventory-numbers", "Inventory Transactions": "/sales/inventory-transactions", "Stream": "/stream", "Global Stream": "/global-stream", "Working Time Calendars": "/working-time-calendars" };
    if (routes[label]) { onClose(); navigate(routes[label]); }
  };
  return (
    <div ref={ref} className="more-panel" style={{ left: collapsed ? 76 : 240 }}>
      {visibleSections.map((sec, si) => (
        <div key={si}>
          {si > 0 && <div className="more-hr" />}
          {sec.title && <p className="more-sec-title">{sec.title}</p>}
          {sec.items.map((item) => (
            <div key={item.label}>
              <button className="more-item" onClick={() => item.children ? setOpenSub(openSub === item.label ? null : item.label) : handleItemClick(item.label)}>
                <div className="more-ic" style={{ background: item.bg }}><item.icon size={15} style={{ color: item.color }} /></div>
                {item.label}
                {item.children && (<ChevronRight size={13} className={"more-chv" + (openSub === item.label ? " open" : "")} />)}
              </button>
              {item.children && (
                <div className={"more-sub" + (openSub === item.label ? " open" : "")}>
                  {item.children.map((child) => (
                    <button key={child.label} className="more-sub-item" onClick={() => handleItemClick(child.label)}>
                      <child.icon size={12} style={{ color: "#9ba8c4" }} />{child.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

const Section = ({ title, items }) => {
  const [openItem, setOpenItem] = useState(null);
  return (
    <div>
      {title && <p className="sb-sec-lbl">{title}</p>}
      {items.map((item) => (
        <div className="sb-row" key={item.label}>
          <NavLink to={item.path || "#"} onClick={(e) => { if (item.children) { e.preventDefault(); setOpenItem(openItem === item.label ? null : item.label); } }} className={({ isActive }) => "sb-a" + (isActive && item.path !== "#" && !item.children ? " act" : "")}>
            <div className="sb-icon-box"><item.icon size={15} style={{ color: item.color }} /></div>
            <span className="sb-lbl">{item.label}</span>
            {item.children && (<ChevronRight size={14} className={"more-chv" + (openItem === item.label ? " open" : "")} />)}
          </NavLink>
          {item.children && (
            <div className={"more-sub" + (openItem === item.label ? " open" : "")}>
              {item.children.map((child) => (
                <NavLink key={child.label} to={child.path} className="more-sub-item" style={{ textDecoration: "none" }} onClick={(e) => e.stopPropagation()}>
                  <child.icon size={12} style={{ color: "#9ba8c4" }} />{child.label}
                </NavLink>
              ))}
            </div>
          )}
          <div className="sb-tip">{item.label}</div>
        </div>
      ))}
    </div>
  );
};

// Turns the flat, admin-editable nav_tab_list into the grouped shape
// Section/MorePanel expect. A "group" entry becomes a section label;
// each "link" entry is resolved against NAV_REGISTRY for its
// icon/color/path. Unknown ids (stale saved data) are skipped safely.
const buildSections = (tabList, role) => {
  const canSeeHrOnlyPages = ["admin", "hr", "superadmin"].includes(String(role || "").toLowerCase());
  const sections = [];
  let current = { title: null, items: [] };
  tabList.forEach((entry) => {
    if (entry.type === "group") {
      if (current.items.length) sections.push(current);
      current = { title: entry.label, items: [] };
    } else {
      const meta = NAV_REGISTRY[entry.id];
      if (!meta) return;
      const item = { label: meta.label, path: meta.path, icon: meta.icon, color: meta.color, bg: meta.bg };
      if (entry.id === "hr") {
        // Attendance is the company-wide HR view - admin/hr only.
        // Everyone else still gets their own Attendance tab inside their
        // own Employees profile, just not this org-wide page.
        item.children = canSeeHrOnlyPages
          ? hrChildren
          : hrChildren.filter((c) => c.label !== "Attendance" && c.label !== "Recruits");
      }
      current.items.push(item);
    }
  });
  if (current.items.length) sections.push(current);
  return sections;
};

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [user, setUser] = useState(null);
  const [navTabList, setNavTabList] = useState(DEFAULT_NAV_TAB_LIST);
  const [brand, setBrand] = useState({ name: "DigitalDose", tagline: "CRM Platform" });
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch("http://localhost:5000/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setUser)
      .catch(() => setUser({ fullname: localStorage.getItem("username"), role: localStorage.getItem("role") }));

    fetch("http://localhost:5000/api/admin/app-settings", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((data) => {
        if (data.nav_tab_list) {
          try { setNavTabList(JSON.parse(data.nav_tab_list)); } catch { /* fall back to default */ }
        }
        setBrand({
          name: data.application_name || "DigitalDose",
          tagline: data.tagline || "CRM Platform",
        });
      })
      .catch(() => {});
  }, []);

  const name = user?.fullname || "User";
  const role = user?.role || "Member";
  const goToUsers = () => { setShowMore(false); navigate("/users"); };
  const goToUserDetail = (e) => { e.stopPropagation(); setShowMore(false); navigate("/users/" + (user?.id || "")); };

  const sections = buildSections(navTabList, role);
  const homeSection = sections[0]?.title === null ? sections[0] : null;
  const restSections = homeSection ? sections.slice(1) : sections;

  return (
    <>
      <style>{css}</style>
      <aside className={"sb" + (collapsed ? " col" : "")}>
        <div className="sb-logo">
          <div className="sb-mark"><span className="sb-mark-letter">{brand.name.charAt(0).toUpperCase()}</span></div>
          <div className="sb-brand-col">
            <div className="sb-brand">{brand.name}</div>
            <div className="sb-sub">{brand.tagline}</div>
          </div>
        </div>
        {homeSection && <Section items={homeSection.items} />}
        <div className="sb-hr" />
        <nav className="sb-nav">
          {restSections.map((sec, i) => (
            <React.Fragment key={i}>
              <Section title={sec.title} items={sec.items} />
              {i < restSections.length - 1 && <div className="sb-hr" />}
            </React.Fragment>
          ))}
        </nav>
        <button className="sb-more-btn" onClick={() => setShowMore((v) => !v)}><MoreHorizontal size={16} style={{ color: "#6b7280", flexShrink: 0 }} /><span className="sb-more-txt">More</span></button>
        <div className="sb-user" onClick={goToUsers}>
          <div className="sb-user-av">{name.charAt(0).toUpperCase()}</div>
          <div className="sb-user-info"><div className="sb-user-name">{name}</div><div className="sb-user-role">{role}</div></div>
          <button className="sb-user-settings" onClick={goToUserDetail}><Settings size={13} /></button>
        </div>
        <button className="sb-tog" onClick={() => setCollapsed((c) => !c)}>{collapsed ? <PanelLeftOpen size={11} /> : <PanelLeftClose size={11} />}</button>
      </aside>
      {showMore && <MorePanel collapsed={collapsed} onClose={() => setShowMore(false)} role={role} />}
    </>
  );
};
export default Sidebar;