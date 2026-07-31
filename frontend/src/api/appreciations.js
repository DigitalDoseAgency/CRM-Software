import axios from 'axios';

const API_URL = 'http://localhost:5000/api/appreciations';

const authHeaders = () => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  return { headers: { Authorization: `Bearer ${token}` } };
};

export const getAppreciations = () => {
  return axios.get(API_URL, authHeaders());
};

export const createAppreciation = (payload) => {
  return axios.post(API_URL, payload, authHeaders());
};

export const updateAppreciation = (id, payload) => {
  return axios.put(`${API_URL}/${id}`, payload, authHeaders());
};

export const deleteAppreciation = (id) => {
  return axios.delete(`${API_URL}/${id}`, authHeaders());
};