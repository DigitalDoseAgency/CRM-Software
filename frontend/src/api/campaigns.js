import api from "./axiosConfig";

const BASE = "/api/campaigns";

export const getCampaigns = async () => {
  const res = await api.get(`${BASE}/`);
  return res.data;
};

export const createCampaign = async (data) => {
  const res = await api.post(`${BASE}/`, data);
  return res.data;
};

export const deleteCampaign = async (id) => {
  const res = await api.delete(`${BASE}/${id}`);
  return res.data;
};

export const updateCampaign = async (id, data) => {
  const res = await api.put(`${BASE}/${id}`, data);
  return res.data;
};