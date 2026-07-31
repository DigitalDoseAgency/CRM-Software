import axios from "axios";

const BASE = "http://localhost:5000/api/reports";

const authHeaders = (params) => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  params,
});

export const getReports     = ()         => axios.get(BASE, authHeaders());
export const getReport      = (id)       => axios.get(`${BASE}/${id}`, authHeaders());
export const createReport   = (data)     => axios.post(BASE, data, authHeaders());
export const updateReport   = (id, data) => axios.put(`${BASE}/${id}`, data, authHeaders());
export const deleteReport   = (id)       => axios.delete(`${BASE}/${id}`, authHeaders());
export const bulkDeleteReports = (ids)   => axios.post(`${BASE}/bulk-delete`, { ids }, authHeaders());
export const runReport      = (id)       => axios.post(`${BASE}/${id}/run`, {}, authHeaders());
export const previewReport  = (config)   => axios.post(`${BASE}/preview`, config, authHeaders());
export const getReportsMeta = ()         => axios.get(`${BASE}/meta`, authHeaders());