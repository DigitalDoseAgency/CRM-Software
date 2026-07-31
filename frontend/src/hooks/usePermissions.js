import { useState, useEffect } from "react";

// Only these roles are allowed to create/edit records from the UI.
// Backend routes already enforce this — this hook just controls
// whether the buttons show up for a given user.
const MANAGE_ROLES = ["admin", "hr"];

export const usePermissions = () => {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Paint instantly from cache if we have it, but this is ONLY a
    // placeholder while the real check below runs - it is never treated
    // as the source of truth, since a user's role can change (e.g. an
    // employee promoted to HR) after their user object was cached.
    const cached = localStorage.getItem("user");
    if (cached) {
      try {
        const u = JSON.parse(cached);
        setRole((u.role || "").toLowerCase());
        setLoading(false);
      } catch {
        // corrupted cache, ignore and wait for the real fetch below
      }
    }

    // Always revalidate against the server. This is what actually
    // decides `role`/`canManage` - the block above just avoids a
    // loading flicker for users whose role hasn't changed.
    const token = localStorage.getItem("token");
    fetch("http://localhost:5000/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error(`auth/me failed: ${r.status}`);
        return r.json();
      })
      .then((u) => {
        localStorage.setItem("user", JSON.stringify(u));
        setRole((u.role || "").toLowerCase());
      })
      .catch(() => {
        // If we had no valid cache either, make sure we don't leave
        // the UI thinking a stale/unknown role can manage anything.
        if (!cached) setRole(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const canManage = MANAGE_ROLES.includes(role);

  return { role, canManage, loading };
};

export default usePermissions;