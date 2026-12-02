import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const errMsg = (e) => e.response?.data?.message || e.message || 'Something went wrong';
export const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-');
export const fmtDur = (m) => `${Math.floor((m || 0) / 60)}h ${(m || 0) % 60}m`;
export const money = (n) => `\u20B9${Number(n || 0).toLocaleString('en-IN')}`;
export const MOBILE_RE = /^[6-9]\d{9}$/;
export const TYPES = ['Car', 'Bike', 'Auto', 'Other'];

export default api;
