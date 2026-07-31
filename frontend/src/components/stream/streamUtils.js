// Turns "ProjectTask" -> "project task", "Project" -> "project"
export const humanizeEntity = (entityType) => {
  if (!entityType) return "record";
  return entityType
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase();
};

// Turns "date_start" -> "Start Date", "status" -> "Status"
export const humanizeField = (field) => {
  if (!field) return "";
  return field
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

// Some rows (manually seeded test data, older writers, etc.) store the present-tense
// form ("create"/"update"/"delete") instead of the past-tense form the rest of the
// app writes ("created"/"updated"/"deleted"). Normalize so display never breaks.
const ACTION_ALIASES = {
  create: "created",
  created: "created",
  update: "updated",
  updated: "updated",
  delete: "deleted",
  deleted: "deleted",
};

export const normalizeAction = (action) => {
  if (!action) return "updated";
  return ACTION_ALIASES[action.toLowerCase()] || action;
};

export const ACTION_VERB = {
  created: "created",
  updated: "updated",
  deleted: "deleted",
};

export const ACTION_DOT_CLASS = {
  created: "st-dot-created",
  updated: "st-dot-updated",
  deleted: "st-dot-deleted",
};

export const formatClock = (isoString) => {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
};

export const formatRelative = (isoString) => {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const dayLabel = (isoString) => {
  const d = new Date(isoString);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(d, today)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
};

// Groups a flat, already-sorted (desc) list of activity entries into
// { "Today": [...], "Yesterday": [...], "July 10, 2026": [...] }
export const groupByDay = (entries) => {
  const groups = {};
  entries.forEach((e) => {
    const label = dayLabel(e.created_at);
    if (!groups[label]) groups[label] = [];
    groups[label].push(e);
  });
  return groups;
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