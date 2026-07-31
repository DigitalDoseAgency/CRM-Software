import React from "react";
import { useParams, Navigate } from "react-router-dom";
import GenericListPage from "../components/salesPurchases/GenericListPage";
import { SALES_PURCHASES_CONFIG } from "../config/salesPurchasesConfig";
import { useCurrentUser, isAdminRole } from "../hooks/useCurrentUser";
import "../styles/salesPurchases.css";

const SalesPurchasesModule = () => {
  const { entityKey } = useParams();
  const config = SALES_PURCHASES_CONFIG[entityKey];
  const { user, loading } = useCurrentUser();

  // The entire Sales & Purchases module (all entities) is admin/HR only.
  if (loading) return null;
  if (!isAdminRole(user?.role)) {
    return <Navigate to="/" replace />;
  }

  if (!config) {
    return <Navigate to="/sales/products" replace />;
  }

  return <GenericListPage key={entityKey} config={config} />;
};

export default SalesPurchasesModule;