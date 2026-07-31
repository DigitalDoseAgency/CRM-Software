export const TYPE_CLASS = {
  Contract: "doc-badge-contract",
  Invoice: "doc-badge-invoice",
  Proposal: "doc-badge-proposal",
  Report: "doc-badge-report",
  Certificate: "doc-badge-certificate",
  Other: "doc-badge-other",
};

export const STATUS_CLASS = {
  Active: "doc-badge-active",
  Draft: "doc-badge-draft",
  Expired: "doc-badge-expired",
  Archived: "doc-badge-archived",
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