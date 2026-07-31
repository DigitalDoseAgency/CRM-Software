export const STAGE_CLASS = {
  "To Do": "pt-badge-todo",
  "In Progress": "pt-badge-progress",
  Done: "pt-badge-done",
};

export const PRIORITY_CLASS = {
  Low: "pt-pri-low",
  Normal: "pt-pri-normal",
  High: "pt-pri-high",
  Urgent: "pt-pri-urgent",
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