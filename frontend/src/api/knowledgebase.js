import axios from "axios";

// These base URLs align exactly with your app.py blueprint registration
const API_BASE = "http://localhost:5000/api/kb/articles";
const OPTIONS_BASE = "http://localhost:5000/api/kb/options";

export const getArticles = async () => {
  try {
    const response = await axios.get(API_BASE);
    return response.data;
  } catch (error) {
    console.error("API Error [getArticles]:", error);
    throw error;
  }
};

export const getArticle = async (id) => {
  try {
    const response = await axios.get(`${API_BASE}/${id}`);
    return response.data;
  } catch (error) {
    console.error(`API Error [getArticle ${id}]:`, error);
    throw error;
  }
};

export const createArticle = async (data) => {
  try {
    const response = await axios.post(API_BASE, data);
    return response.data;
  } catch (error) {
    console.error("API Error [createArticle]:", error);
    throw error;
  }
};

export const updateArticle = async (id, data) => {
  try {
    const response = await axios.put(`${API_BASE}/${id}`, data);
    return response.data;
  } catch (error) {
    console.error(`API Error [updateArticle ${id}]:`, error);
    throw error;
  }
};

export const getOptions = async () => {
  try {
    const response = await axios.get(OPTIONS_BASE);
    return response.data;
  } catch (error) {
    console.error("API Error [getOptions]:", error);
    throw error;
  }
};