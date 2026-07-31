import api from "./axiosConfig";

const BASE = "/api/leads";

export const getLeads = (params) => api.get(BASE, { params });
export const createLead = (data) => api.post(BASE, data);
export const updateLead = (id, data) => api.put(`${BASE}/${id}`, data);
export const deleteLead = (id) => api.delete(`${BASE}/${id}`);