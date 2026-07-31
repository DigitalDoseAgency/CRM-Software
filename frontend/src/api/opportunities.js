import api from "./axiosConfig";

const BASE = "/api/opportunities";

export const getOpportunities = (params) => api.get(BASE, { params });
export const createOpportunity = (data) => api.post(BASE, data);
export const updateOpportunity = (id, data) => api.put(`${BASE}/${id}`, data);
export const deleteOpportunity = (id) => api.delete(`${BASE}/${id}`);