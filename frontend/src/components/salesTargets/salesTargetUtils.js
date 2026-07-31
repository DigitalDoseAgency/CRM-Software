export const STATUS_CLASS = {
  Active: "st-badge-active",
  Completed: "st-badge-completed",
  Missed: "st-badge-missed",
};

export const formatDate = (value) => {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

export const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") return "--";
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return `$${num.toLocaleString()}`;
};

export const progressBarColor = (percent) => {
  if (percent === null || percent === undefined) return "#cbd5e1";
  if (percent >= 100) return "#0a7c42";
  if (percent >= 60) return "#c0392b";
  if (percent >= 30) return "#e08a3f";
  return "#c0392b";
};