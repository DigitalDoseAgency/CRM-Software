export const STATUS_CLASS = {
  Active: "pj-badge-active",
  Completed: "pj-badge-completed",
  "On Hold": "pj-badge-hold",
  Cancelled: "pj-badge-cancelled",
};

export const formatDate = (value) => {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

export const getInitials = (name) => {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

// Groups a flat project list into { boardName: [projects...] } for the
// grouped list view (mirrors the "Marketing" section grouping from EspoCRM).
export const groupByBoard = (projects) => {
  const groups = {};
  projects.forEach((p) => {
    const key = p.board || "General";
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  });
  return groups;
};
