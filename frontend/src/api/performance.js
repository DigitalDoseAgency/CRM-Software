import axios from "axios";
const BASE = "http://localhost:5000/api";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getPerformanceObjectives = () => 
  axios.get(`${BASE}/performance_objectives`, authHeaders());

// These were previously done with raw fetch() calls that sent no auth
// token at all - now that the backend requires a login, they need to
// go through the same authenticated client as everything else.
export const createPerformanceObjective = (data) =>
  axios.post(`${BASE}/performance_objectives`, data, authHeaders());

export const updatePerformanceObjective = (id, data) =>
  axios.put(`${BASE}/performance_objectives/${id}`, data, authHeaders());

export const deletePerformanceObjective = (id) =>
  axios.delete(`${BASE}/performance_objectives/${id}`, authHeaders());