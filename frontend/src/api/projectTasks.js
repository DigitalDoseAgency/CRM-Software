import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = (params) => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  params,
});

export const getProjectTasks   = (params)   => axios.get(`${BASE}/project-tasks`, authHeaders(params));
export const getProjectTask    = (id)       => axios.get(`${BASE}/project-tasks/${id}`, authHeaders());
export const createProjectTask = (data)     => axios.post(`${BASE}/project-tasks`, data, authHeaders());
export const updateProjectTask = (id, data) => axios.put(`${BASE}/project-tasks/${id}`, data, authHeaders());
export const deleteProjectTask = (id)       => axios.delete(`${BASE}/project-tasks/${id}`, authHeaders());