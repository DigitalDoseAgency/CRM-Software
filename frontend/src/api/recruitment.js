import api from './axiosConfig';

export const getRecruitmentStats = () => api.get('/api/recruitment/stats');
export const getDashboardStats = () => api.get('/api/recruitment/dashboard-stats');
export const getDashboardExtra = () => api.get('/api/recruitment/dashboard-extra');
export const getCandidates = () => api.get('/api/recruitment/candidates');
export const getCandidateById = (id) => api.get(`/api/recruitment/candidates/${id}`);
export const updateCandidate = (id, data) => api.put(`/api/recruitment/candidates/${id}`, data);
export const deleteCandidate = (id) => api.delete(`/api/recruitment/candidates/${id}`);