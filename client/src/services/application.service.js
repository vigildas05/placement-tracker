import api from './api';

const unwrap = (response) => response.data.data;

// Drops empty query values so the API only sees filters the user actually set.
const cleanParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));

export const listApplications = (params) =>
  api.get('/applications', { params: cleanParams(params) }).then(unwrap);

export const getStats = () => api.get('/applications/stats').then(unwrap);

export const getApplication = (id) => api.get(`/applications/${id}`).then(unwrap);

export const createApplication = (payload) => api.post('/applications', payload).then(unwrap);

export const updateApplication = (id, payload) =>
  api.put(`/applications/${id}`, payload).then(unwrap);

export const updateApplicationStatus = (id, status) =>
  api.patch(`/applications/${id}/status`, { status }).then(unwrap);

export const deleteApplication = (id) => api.delete(`/applications/${id}`).then(unwrap);
