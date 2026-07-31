import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = (params) => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  params,
});

export const getProjects   = (params)   => axios.get(`${BASE}/projects`, authHeaders(params));
export const getProject    = (id)       => axios.get(`${BASE}/projects/${id}`, authHeaders());
export const createProject = (data)     => axios.post(`${BASE}/projects`, data, authHeaders());
export const updateProject = (id, data) => axios.put(`${BASE}/projects/${id}`, data, authHeaders());
export const deleteProject = (id)       => axios.delete(`${BASE}/projects/${id}`, authHeaders());