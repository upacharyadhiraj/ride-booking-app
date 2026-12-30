import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');

export const TOKEN_STORAGE_KEY = 'rideflow_token';
export const USER_STORAGE_KEY = 'rideflow_user';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    // Only emit session-expired logout for authenticated endpoints, never for login attempts
    if (status === 401 && !reqUrl.includes('/api/auth/login') && localStorage.getItem(TOKEN_STORAGE_KEY)) {
      window.dispatchEvent(new CustomEvent('rideflow:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export { API_BASE_URL };
export default api;
