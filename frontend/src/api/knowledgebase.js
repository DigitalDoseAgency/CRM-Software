import axios from "axios";

const API_BASE = "http://localhost:5000/api/kb/articles";
const OPTIONS_BASE = "http://localhost:5000/api/kb/options";

export const getArticles = async () => {
  const response = await axios.get(API_BASE);
  return response.data;
};

export const getArticle = async (id) => {
  const response = await axios.get(`${API_BASE}/${id}`);
  return response.data;
};

export const createArticle = async (data) => {
  const response = await axios.post(API_BASE, data);
  return response.data;
};

export const updateArticle = async (id, data) => {
  const response = await axios.put(`${API_BASE}/${id}`, data);
  return response.data;
};

export const getOptions = async () => {
  const response = await axios.get(OPTIONS_BASE);
  return response.data;
};