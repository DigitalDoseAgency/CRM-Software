import api from "../api/axiosConfig";

const ARTICLES_PATH = "/api/kb/articles";
const OPTIONS_PATH = "/api/kb/options";

export const getArticles = async () => {
  try {
    const response = await api.get(ARTICLES_PATH);
    return response.data;
  } catch (error) {
    console.error("API Error [getArticles]:", error);
    throw error;
  }
};

export const getArticle = async (id) => {
  try {
    const response = await api.get(`${ARTICLES_PATH}/${id}`);
    return response.data;
  } catch (error) {
    console.error(`API Error [getArticle ${id}]:`, error);
    throw error;
  }
};

export const createArticle = async (data) => {
  try {
    const response = await api.post(ARTICLES_PATH, data);
    return response.data;
  } catch (error) {
    console.error("API Error [createArticle]:", error);
    throw error;
  }
};

export const updateArticle = async (id, data) => {
  try {
    const response = await api.put(`${ARTICLES_PATH}/${id}`, data);
    return response.data;
  } catch (error) {
    console.error(`API Error [updateArticle ${id}]:`, error);
    throw error;
  }
};

export const deleteArticle = async (id) => {
  try {
    const response = await api.delete(`${ARTICLES_PATH}/${id}`);
    return response.data;
  } catch (error) {
    console.error(`API Error [deleteArticle ${id}]:`, error);
    throw error;
  }
};

export const getOptions = async () => {
  try {
    const response = await api.get(OPTIONS_PATH);
    return response.data;
  } catch (error) {
    console.error("API Error [getOptions]:", error);
    throw error;
  }
};