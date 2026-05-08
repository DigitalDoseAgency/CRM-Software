import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE || "";

export const getDesignations = async ({ q = "", view = "list" } = {}) => {
  const res = await axios.get(`${API_BASE}/api/designations`, {
    params: { q, view },
    withCredentials: true,
  });
  return res.data;
};

export const getDesignation = async (id) => {
  const res = await axios.get(`${API_BASE}/api/designations/${id}`, {
    withCredentials: true,
  });
  return res.data;
  };

export const createDesignation = async (payload) => {
  const res = await axios.post(`${API_BASE}/api/designations`, payload, {
    withCredentials: true,
  });
  return res.data;
};

export const updateDesignation = async (id, payload) => {
  const res = await axios.put(`${API_BASE}/api/designations/${id}`, payload, {
    withCredentials: true,
  });
  return res.data;
};

export const deleteDesignation = async (id) => {
  const res = await axios.delete(`${API_BASE}/api/designations/${id}`, {
    withCredentials: true,
     });
  return res.data;
};