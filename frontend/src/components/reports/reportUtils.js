export const ENTITY_TYPES = ["Call", "Contact", "Lead", "Opportunity", "Task"];

export const REPORT_TYPE_OPTIONS = ["Grid", "List"];

export const DATE_RANGE_OPTIONS = [
  { value: "current_year", label: "Current Year" },
  { value: "current_month", label: "Current Month" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "last_90_days", label: "Last 90 Days" },
  { value: "all_time", label: "All Time" },
];

// Every chart type the ReportView is able to render under the details
// table. "column"/"line"/"area"/"stacked_area" plot against the
// trend (time-bucketed) data; "pie"/"donut"/"funnel"/"waterfall" plot
// against the group-totals data. See ReportView.jsx: <ReportChart />.
export const CHART_TYPE_OPTIONS = [
  { value: "column", label: "Column Chart" },
  { value: "line", label: "Line Chart" },
  { value: "area", label: "Area Chart" },
  { value: "stacked_area", label: "Ribbon Chart (Stacked Area)" },
  { value: "pie", label: "Pie Chart" },
  { value: "donut", label: "Donut Chart" },
  { value: "funnel", label: "Funnel Chart" },
  { value: "waterfall", label: "Waterfall Chart" },
];

// Fallback field metadata — overridden at runtime by GET /api/reports/meta.
// Kept here so the drawer still works if that call hasn't resolved yet.
export const ENTITY_FIELDS_FALLBACK = {
  Call: {
    group_by_options: ["status", "direction", "assigned_user", "teams", "parent_type"],
    date_fields: ["created_at", "date_start"],
  },
  Contact: {
    group_by_options: ["assigned_to", "team", "address_city", "address_state", "address_country"],
    date_fields: ["created_at"],
  },
  Lead: {
    group_by_options: ["status", "source", "industry", "assigned_user", "team", "campaign"],
    date_fields: ["created_at"],
  },
  Opportunity: {
    group_by_options: ["stage", "lead_source", "assigned_user", "team"],
    date_fields: ["created_at", "close_date"],
  },
  Task: {
    group_by_options: ["status", "priority", "assigned_user", "teams", "parent_type"],
    date_fields: ["created_at", "due_date"],
  },
};

// Column presets for List-type reports per entity.
export const LIST_COLUMNS = {
  Call: [
    { key: "name", label: "Subject" },
    { key: "status", label: "Status" },
    { key: "direction", label: "Direction" },
    { key: "assigned_user", label: "Assigned User" },
    { key: "created_at", label: "Created" },
  ],
  Contact: [
    { key: "full_name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "assigned_to", label: "Assigned To" },
    { key: "created_at", label: "Created" },
  ],
  Lead: [
    { key: "full_name", label: "Name" },
    { key: "status", label: "Status" },
    { key: "source", label: "Source" },
    { key: "assigned_user", label: "Assigned User" },
    { key: "created_at", label: "Created" },
  ],
  Opportunity: [
    { key: "name", label: "Name" },
    { key: "stage", label: "Stage" },
    { key: "amount", label: "Amount" },
    { key: "assigned_user", label: "Assigned User" },
    { key: "created_at", label: "Created" },
  ],
  Task: [
    { key: "title", label: "Subject" },
    { key: "status", label: "Status" },
    { key: "priority", label: "Priority" },
    { key: "assigned_user", label: "Assigned User" },
    { key: "created_at", label: "Created" },
  ],
};

export const fieldLabel = (field) => {
  if (!field) return "--";
  return field
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

export const formatDateTime = (value) => {
  if (!value) return "--";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};