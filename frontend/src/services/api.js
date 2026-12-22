import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
}

// Subjects
export const subjectAPI = {
  getAll: () => api.get('/subjects'),
  getOne: (id) => api.get(`/subjects/${id}`),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  delete: (id) => api.delete(`/subjects/${id}`),
}

// Study Sessions
export const sessionAPI = {
  getAll: (params) => api.get('/study-sessions', { params }),
  getOne: (id) => api.get(`/study-sessions/${id}`),
  create: (data) => api.post('/study-sessions', data),
  update: (id, data) => api.put(`/study-sessions/${id}`, data),
  updateStatus: (id, status) => api.patch(`/study-sessions/${id}/status`, { status }),
  delete: (id) => api.delete(`/study-sessions/${id}`),
}

// Examinations
export const examAPI = {
  getAll: () => api.get('/examinations'),
  getOne: (id) => api.get(`/examinations/${id}`),
  create: (data) => api.post('/examinations', data),
  update: (id, data) => api.put(`/examinations/${id}`, data),
  delete: (id) => api.delete(`/examinations/${id}`),
}

// Goals
export const goalAPI = {
  getAll: (params) => api.get('/study-goals', { params }),
  getOne: (id) => api.get(`/study-goals/${id}`),
  create: (data) => api.post('/study-goals', data),
  update: (id, data) => api.put(`/study-goals/${id}`, data),
  delete: (id) => api.delete(`/study-goals/${id}`),
}

// Progress
export const progressAPI = {
  getSummary: (period) => api.get('/progress/summary', { params: { period } }),
  getWeekly: () => api.get('/progress/weekly'),
  getMonthly: () => api.get('/progress/monthly'),
}

// Notifications
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/mark-all-read'),
  delete: (id) => api.delete(`/notifications/${id}`),
  generateReminders: () => api.post('/notifications/generate-reminders'),
}

// Settings
export const settingsAPI = {
  get: () => api.get('/settings'),
  updateProfile: (data) => api.put('/settings/profile', data),
  updateNotifications: (data) => api.put('/settings/notifications', data),
}

// Dashboard
export const dashboardAPI = {
  get: () => api.get('/dashboard'),
}
