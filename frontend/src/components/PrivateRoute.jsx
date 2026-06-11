import { Navigate, Outlet } from "react-router-dom";

const PrivateRoute = () => {
  // Check both storages
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");

  return token ? <Outlet /> : <Navigate to="/login" replace />;
};

export default PrivateRoute;