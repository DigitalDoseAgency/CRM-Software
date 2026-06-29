import { Navigate, Outlet, useLocation } from "react-router-dom";

const PrivateRoute = () => {
  const location = useLocation();
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");

  if (!token) {
    console.log("PrivateRoute: No token found. Redirecting from:", location.pathname);
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default PrivateRoute;