import {
  Home, UserCheck, TrendingUp, DollarSign, Mail, CalendarDays,
  Video, PhoneCall, CheckSquare2, LifeBuoy, Briefcase, BookMarked,
  Settings, Building2,
} from "lucide-react";

// Master registry of every top-level sidebar link: icon, color, path.
// The Navbar tab in Settings > User Interface only stores ORDER and
// WHICH ids are present (nav_tab_list) — it never redefines icons or
// colors, so a saved layout never goes stale if this file changes.
export const NAV_REGISTRY = {
  home:            { label: "Home",           path: "/dashboard",     icon: Home,         color: "#6366f1", bg: "#eef2ff" },
  accounts:        { label: "Accounts",       path: "/accounts",      icon: Building2,    color: "#3b82f6", bg: "#eff6ff" },
  contacts:        { label: "Contacts",       path: "/contacts",      icon: UserCheck,    color: "#8b5cf6", bg: "#f5f3ff" },
  leads:           { label: "Leads",          path: "/leads",         icon: TrendingUp,   color: "#f59e0b", bg: "#fffbeb" },
  opportunities:   { label: "Opportunities",  path: "/opportunities", icon: DollarSign,   color: "#10b981", bg: "#ecfdf5" },
  emails:          { label: "Emails",         path: "/emails",        icon: Mail,         color: "#6366f1", bg: "#eef2ff" },
  calendar:        { label: "Calendar",       path: "/calendar",      icon: CalendarDays, color: "#ec4899", bg: "#fdf2f8" },
  meetings:        { label: "Meetings",       path: "/meetings",      icon: Video,        color: "#14b8a6", bg: "#f0fdfa" },
  calls:           { label: "Calls",          path: "/calls",         icon: PhoneCall,    color: "#f97316", bg: "#fff7ed" },
  tasks:           { label: "Tasks",          path: "/tasks",         icon: CheckSquare2, color: "#06b6d4", bg: "#ecfeff" },
  cases:           { label: "Cases",          path: "/cases",         icon: LifeBuoy,     color: "#ef4444", bg: "#fef2f2" },
  hr:              { label: "HR",             path: "/hr/employees",  icon: Briefcase,    color: "#ef4444", bg: "#fef2f2" },
  "knowledge-base":{ label: "Knowledge Base", path: "/knowledge-base",icon: BookMarked,   color: "#84cc16", bg: "#f7fee7" },
  administration:  { label: "Administration", path: "/administration",icon: Settings,     color: "#64748b", bg: "#f1f5f9" },
};

export const DEFAULT_NAV_TAB_LIST = [
  { id: "home", type: "link" },
  { id: "grp-crm", type: "group", label: "CRM" },
  { id: "accounts", type: "link" },
  { id: "contacts", type: "link" },
  { id: "leads", type: "link" },
  { id: "opportunities", type: "link" },
  { id: "grp-activities", type: "group", label: "Activities" },
  { id: "emails", type: "link" },
  { id: "calendar", type: "link" },
  { id: "meetings", type: "link" },
  { id: "calls", type: "link" },
  { id: "tasks", type: "link" },
  { id: "grp-support", type: "group", label: "Support" },
  { id: "cases", type: "link" },
  { id: "hr", type: "link" },
  { id: "knowledge-base", type: "link" },
  { id: "administration", type: "link" },
];

export const QUICK_CREATE_REGISTRY = {
  account:     { label: "Account",     path: "/accounts?showModal=true" },
  contact:     { label: "Contact",     path: "/contacts/create" },
  lead:        { label: "Lead",        path: "/leads/create" },
  opportunity: { label: "Opportunity", path: "/opportunities/create" },
  meeting:     { label: "Meeting",     path: "/meetings/create" },
  call:        { label: "Call",        path: "/calls/create" },
  task:        { label: "Task",        path: "/tasks/create" },
  case:        { label: "Case",        path: "/cases?showModal=true" },
  email:       { label: "Email",       path: "/emails" },
};

export const DEFAULT_QUICK_CREATE_LIST = [
  "account", "contact", "lead", "opportunity",
  "meeting", "call", "task", "case", "email",
];