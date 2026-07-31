import { useEffect, useState } from "react";
import api from "../api/axiosConfig";

const ADMIN_ROLES = ["admin", "hr", "superadmin"];
export const isAdminRole = (role) => ADMIN_ROLES.includes(String(role || "").toLowerCase());

let cachedUser = null;

export const useCurrentUser = () => {
  const [user, setUser] = useState(cachedUser);
  const [loading, setLoading] = useState(!cachedUser);

  useEffect(() => {
    if (cachedUser) return;
    let cancelled = false;

    api
      .get("/api/auth/me")
      .then((res) => {
        if (cancelled) return;
        cachedUser = res.data;
        setUser(res.data);
      })
      .catch((err) => console.error("Failed to fetch current user", err))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, []);

  return { user, loading };
};