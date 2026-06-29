import axios from "axios";
const BASE = "http://localhost:5000/api";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getPerformanceObjectives = () => 
  axios.get(`${BASE}/performance_objectives`, authHeaders());