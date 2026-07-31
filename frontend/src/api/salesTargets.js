import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = (params) => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  params,
});

export const getSalesTargets   = (params)   => axios.get(`${BASE}/sales-targets`, authHeaders(params));
export const createSalesTarget = (data)     => axios.post(`${BASE}/sales-targets`, data, authHeaders());
export const updateSalesTarget = (id, data) => axios.put(`${BASE}/sales-targets/${id}`, data, authHeaders());
export const deleteSalesTarget = (id)       => axios.delete(`${BASE}/sales-targets/${id}`, authHeaders());
export const bulkDeleteSalesTargets = (ids) => axios.post(`${BASE}/sales-targets/bulk-delete`, { ids }, authHeaders());