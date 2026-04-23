import axios from "axios";


const BASE = "http://localhost:5000/api";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});


// --- LEAVES (NEW) ---
export const getEmployees = () => axios.get(`${BASE}/users/employees`, authHeaders());
export const getLeaves        = ()         => axios.get(`${BASE}/leaves`, authHeaders());
export const createLeave      = (data)     => axios.post(`${BASE}/leaves`, data, authHeaders());
export const updateLeave      = (id, data) => axios.put(`${BASE}/leaves/${id}`, data, authHeaders());
export const deleteLeave      = (id)       => axios.delete(`${BASE}/leaves/${id}`, authHeaders());
export const getMyLeaveSummary = () => axios.get(`${BASE}/leaves/my-summary`, authHeaders());
export const bulkDeleteLeaves = (ids)      => axios.post(`${BASE}/leaves/bulk-delete`, { ids }, authHeaders());