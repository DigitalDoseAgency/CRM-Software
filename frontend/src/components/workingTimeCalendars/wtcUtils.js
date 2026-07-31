export const DAYS = [
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" },
  { key: "sun", label: "Sun" },
];

export const formatDate = (value) => {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

// "09:00-18:00, 14:00-20:00" -> [{start:"09:00", end:"18:00"}, ...]
export const parseSlotsInput = (value) =>
  (value || "")
    .split(",")
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [start, end] = chunk.split("-").map((v) => v.trim());
      return { start, end };
    })
    .filter((s) => s.start && s.end);

// [{start:"09:00", end:"18:00"}] -> "09:00 – 18:00"
export const formatSlots = (slots) => {
  if (!slots || slots.length === 0) return "--";
  return slots.map((s) => `${s.start} – ${s.end}`).join(", ");
};

// [{start:"09:00", end:"18:00"}] -> "09:00-18:00" (for repopulating the edit form input)
export const slotsToInput = (slots) =>
  (slots || []).map((s) => `${s.start}-${s.end}`).join(", ");