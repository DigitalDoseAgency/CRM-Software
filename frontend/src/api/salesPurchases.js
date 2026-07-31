import axios from "axios";

const BASE = "http://localhost:5000/api/sales";
const ROOT = "http://localhost:5000";

const authHeaders = (params) => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  params,
});

export const listRecords  = (endpoint, params)      => axios.get(`${BASE}/${endpoint}`, authHeaders(params));
export const getRecord    = (endpoint, id)          => axios.get(`${BASE}/${endpoint}/${id}`, authHeaders());
export const createRecord = (endpoint, data)        => axios.post(`${BASE}/${endpoint}`, data, authHeaders());
export const updateRecord = (endpoint, id, data)    => axios.put(`${BASE}/${endpoint}/${id}`, data, authHeaders());
export const deleteRecord = (endpoint, id)          => axios.delete(`${BASE}/${endpoint}/${id}`, authHeaders());

// Used to populate party-select dropdowns (accounts, suppliers, warehouses, products...)
// endpointUrl is an absolute path e.g. "/api/accounts" or "/api/sales/suppliers"
export const fetchOptions = (endpointUrl) => axios.get(`${ROOT}${endpointUrl}`, authHeaders());