import axios from 'axios';

const API_URL = 'http://localhost:5000/api/appreciations';

export const getAppreciations = () => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  return axios.get(API_URL, {
    headers: { Authorization: `Bearer ${token}` }
  });
};