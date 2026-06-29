import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // This is mandatory for cookies
});

// Add an interceptor to ensure the token is sent if you have it in localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token"); // Or wherever you store your JWT
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getDesignations = async ({ q = "", view = "list" } = {}) => {
  const res = await api.get(`/api/designations`, { params: { q, view } });
  return res.data;
};

export const getDesignation = async (id) => {
  const res = await api.get(`/api/designations/${id}`);
  return res.data;
};

export const createDesignation = async (payload) => {
  const res = await api.post(`/api/designations`, payload);
  return res.data;
};

export const updateDesignation = async (id, payload) => {
  const res = await api.put(`/api/designations/${id}`, payload);
  return res.data;
};

export const deleteDesignation = async (id) => {
  const res = await api.delete(`/api/designations/${id}`);
  return res.data;
};