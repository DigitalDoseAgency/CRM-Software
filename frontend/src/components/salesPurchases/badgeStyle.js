const BADGE_PALETTE = [
  { color: "#0a7c42", bg: "#dcf5e9" },
  { color: "#0369a1", bg: "#e0f2fe" },
  { color: "#b45309", bg: "#fef3c7" },
  { color: "#4338ca", bg: "#ede9fe" },
  { color: "#7c3aed", bg: "#f3e8ff" },
  { color: "#c0392b", bg: "#fdecea" },
  { color: "#64748b", bg: "#f1f5f9" },
];

const GRAY = { color: "#64748b", bg: "#f1f5f9" };
const BLUE = { color: "#0369a1", bg: "#e0f2fe" };
const INDIGO = { color: "#4338ca", bg: "#ede9fe" };
const GREEN = { color: "#0a7c42", bg: "#dcf5e9" };
const AMBER = { color: "#b45309", bg: "#fef3c7" };
const RED = { color: "#c0392b", bg: "#fdecea" };

// Statuses carry meaning (a Draft and an Overdue invoice are not just
// "different", one needs attention) so give them fixed, semantic colors
// instead of an arbitrary hash. Matched case-insensitively so it works
// across every entity's status vocabulary (Quotes, Invoices, Bills, POs...).
const STATUS_COLORS = {
  draft: GRAY,
  sent: BLUE,
  pending: BLUE,
  "in transit": BLUE,
  confirmed: INDIGO,
  accepted: INDIGO,
  approved: INDIGO,
  fulfilled: INDIGO,
  shipped: INDIGO,
  delivered: GREEN,
  received: GREEN,
  paid: GREEN,
  completed: GREEN,
  active: GREEN,
  applied: GREEN,
  available: GREEN,
  expired: AMBER,
  reserved: AMBER,
  overdue: RED,
  cancelled: RED,
  canceled: RED,
  declined: RED,
  rejected: RED,
  failed: RED,
  damaged: RED,
  refunded: AMBER,
  sold: GRAY,
  inactive: GRAY,
  discontinued: GRAY,
};

export const badgeStyle = (value) => {
  if (!value) return BADGE_PALETTE[6];
  const known = STATUS_COLORS[String(value).trim().toLowerCase()];
  if (known) return known;
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) % BADGE_PALETTE.length;
  }
  return BADGE_PALETTE[Math.abs(hash) % BADGE_PALETTE.length];
};