import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const AUTH_STORAGE_KEY = 'painClinicAuthToken';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const appointmentApi = {
  create: (payload) => api.post('/appointments', payload),
  getById: (id) => api.get(`/appointments/${id}`),
  getSlots: (params) => api.get('/appointments/slots', { params }),
};

export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getAppointments: (params) => api.get('/admin/appointments', { params }),
  getAppointmentById: (id) => api.get(`/admin/appointments/${id}`),
  getTodayAppointments: () => api.get('/admin/appointments/today'),
  getPendingAppointments: () => api.get('/admin/appointments/pending'),
  getCalendarAppointments: (params) => api.get('/admin/appointments/calendar', { params }),
  createOfflineAppointment: (payload) => api.post('/admin/appointments/offline', payload),
  acceptAppointment: (id) => api.patch(`/admin/appointments/${id}/accept`),
  rejectAppointment: (id, payload) => api.patch(`/admin/appointments/${id}/reject`, payload),
  rescheduleAppointment: (id, payload) => api.patch(`/admin/appointments/${id}/reschedule`, payload),
  moveAppointment: (id, payload) => api.patch(`/admin/appointments/${id}/move`, payload),
  completeAppointment: (id) => api.patch(`/admin/appointments/${id}/complete`),
  deleteAppointment: (id) => api.delete(`/admin/appointments/${id}`),
  getSlots: (params) => api.get('/admin/slots', { params }),
  createSlot: (payload) => api.post('/admin/slots', payload),
  updateSlot: (id, payload) => api.put(`/admin/slots/${id}`, payload),
  deleteSlot: (id) => api.delete(`/admin/slots/${id}`),
  getAuditLogs: () => api.get('/admin/audit-logs'),
  getPatients: (params) => api.get('/admin/patients', { params }),
  getPatientById: (id) => api.get(`/admin/patients/${id}`),
  getFollowUps: () => api.get('/admin/follow-ups'),
  createFollowUp: (payload) => api.post('/admin/follow-ups', payload),
  updateFollowUp: (id, payload) => api.patch(`/admin/follow-ups/${id}`, payload),
  getHolidayBlocks: () => api.get('/admin/holidays'),
  createHolidayBlock: (payload) => api.post('/admin/holidays', payload),
  deleteHolidayBlock: (id) => api.delete(`/admin/holidays/${id}`),
  runReminders: () => api.post('/admin/reminders/run'),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (payload) => api.put('/admin/settings', payload),
  updatePatientNotes: (id, payload) => api.patch(`/admin/patients/${id}`, payload),
};

export const buildWhatsAppLink = (phone, text) =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export const authTokenStorage = {
  get: () => (typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_STORAGE_KEY) : null),
  set: (token) => {
    if (typeof window !== 'undefined' && token) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, token);
    }
  },
  clear: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  },
};
