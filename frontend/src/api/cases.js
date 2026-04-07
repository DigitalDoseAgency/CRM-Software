import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getCases        = ()         => axios.get(`${BASE}/cases`, authHeaders());
export const createCase      = (data)     => axios.post(`${BASE}/cases`, data, authHeaders());
export const updateCase      = (id, data) => axios.put(`${BASE}/cases/${id}`, data, authHeaders());
export const deleteCase      = (id)       => axios.delete(`${BASE}/cases/${id}`, authHeaders());
export const bulkDeleteCases = (ids)      => axios.post(`${BASE}/cases/bulk-delete`, { ids }, authHeaders());