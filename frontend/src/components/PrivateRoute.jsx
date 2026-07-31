import { Navigate, Outlet, useLocation } from "react-router-dom";

// Usage stays the same everywhere you already use it:
//   <Route element={<PrivateRoute />}>   -> any logged-in user
//
// To restrict a route to specific roles, pass `roles`:
//   <Route element={<PrivateRoute roles={["admin"]} />}>
//   <Route element={<PrivateRoute roles={["admin", "manager"]} />}>
const PrivateRoute = ({ roles }) => {
  const location = useLocation();
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");

  if (!token) {
    console.log("PrivateRoute: No token found. Redirecting from:", location.pathname);
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0) {
    const userRole = (
      localStorage.getItem("role") || sessionStorage.getItem("role") || ""
    ).toLowerCase();
    const allowed = roles.map((r) => r.toLowerCase());

    if (!allowed.includes(userRole)) {
      console.log(`PrivateRoute: role "${userRole}" not permitted on:`, location.pathname);
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <Outlet />;
};

export default PrivateRoute;