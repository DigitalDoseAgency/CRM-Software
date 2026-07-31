import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = (params) => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  params,
});

export const getStream       = (params) => axios.get(`${BASE}/stream`, authHeaders(params));
export const getGlobalStream = (params) => axios.get(`${BASE}/global-stream`, authHeaders(params));