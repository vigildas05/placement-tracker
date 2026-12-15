import axios from 'axios';

const TOKEN_KEY = 'pt_token';
const AUTH_ENDPOINTS = ['/auth/login', '/auth/register'];

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Registered by AuthContext so this module stays free of React imports.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = typeof handler === 'function' ? handler : () => {};
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthAttempt = AUTH_ENDPOINTS.some((path) => error.config?.url?.endsWith(path));
    // A 401 from login/register means bad credentials, not an expired session.
    if (error.response?.status === 401 && !isAuthAttempt) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export default api;
