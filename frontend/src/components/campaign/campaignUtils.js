export const STATUS_CLASS = {
  Planned: "badge-planned",
  Active: "badge-active",
  Completed: "badge-completed",
};

export const TYPE_CLASS = {
  Email: "type-email",
  Social: "type-social",
  Ads: "type-ads",
};

export const formatDate = (value) => {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

export const formatBudget = (value) => {
  if (value === null || value === undefined || value === "") return "--";
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return `$${num.toLocaleString()}`;
};
