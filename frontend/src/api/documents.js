import axios from "axios";

const BASE = "http://localhost:5000/api";

const authHeaders = (params) => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  params,
});

const authHeadersMultipart = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

export const getDocuments   = (params)       => axios.get(`${BASE}/documents`, authHeaders(params));
export const getDocument    = (id)           => axios.get(`${BASE}/documents/${id}`, authHeaders());
export const uploadDocument = (formData)     => axios.post(`${BASE}/documents/upload`, formData, authHeadersMultipart());
export const updateDocument = (id, formData) => axios.put(`${BASE}/documents/${id}`, formData, authHeadersMultipart());
export const deleteDocument = (id)           => axios.delete(`${BASE}/documents/${id}`, authHeaders());

// Used by the drawer to populate the Accounts picker
export const getAccountsForLinking = () => axios.get(`${BASE}/accounts`, authHeaders());