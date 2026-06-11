import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically add authorization tokens
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth services
export const authApi = {
  register: (payload: any) => api.post('/auth/register', payload).then((res) => res.data),
  login: (payload: any) => api.post('/auth/login', payload).then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data),
};

// Habits services
export const habitsApi = {
  getAll: () => api.get('/habits').then((res) => res.data),
  getToday: () => api.get('/habits/today').then((res) => res.data),
  create: (payload: any) => api.post('/habits', payload).then((res) => res.data),
  delete: (id: string) => api.delete(`/habits/${id}`).then((res) => res.data),
  toggleToday: (id: string) => api.post(`/habits/${id}/toggle`).then((res) => res.data),
};

// Goals services
export const goalsApi = {
  getAll: () => api.get('/goals').then((res) => res.data),
  create: (payload: any) => api.post('/goals', payload).then((res) => res.data),
  increment: (id: string, payload: any) => api.post(`/goals/${id}/increment`, payload).then((res) => res.data),
  resolve: (id: string, payload: any) => api.post(`/goals/${id}/resolve`, payload).then((res) => res.data),
};

// Workouts services
export const workoutsApi = {
  getProfile: () => api.get('/workouts/profile').then((res) => res.data),
  saveProfile: (payload: any) => api.post('/workouts/profile', payload).then((res) => res.data),
  getCurrentPlan: () => api.get('/workouts/plan/current').then((res) => res.data),
  generatePlan: () => api.post('/workouts/generate').then((res) => res.data),
  approvePlan: (payload: any) => api.post('/workouts/plan/approve', payload).then((res) => res.data),
  completeExercise: (id: string, payload: any) => api.post(`/workouts/exercises/${id}/complete`, payload).then((res) => res.data),
};

// Nutrition services
export const nutritionApi = {
  getTarget: () => api.get('/nutrition/target').then((res) => res.data),
  calculateTarget: (payload: any) => api.post('/nutrition/calculate-target', payload).then((res) => res.data),
  parseLog: (payload: any) => api.post('/nutrition/parse', payload).then((res) => res.data),
  saveLog: (payload: any) => api.post('/nutrition/log', payload).then((res) => res.data),
  getSummary: () => api.get('/nutrition/summary').then((res) => res.data),
  getWeekly: () => api.get('/nutrition/weekly').then((res) => res.data),
};

// Analytics services
export const analyticsApi = {
  getMomentum: () => api.get('/analytics/momentum').then((res) => res.data),
  getLifetime: () => api.get('/analytics/lifetime').then((res) => res.data),
  getGoalsProgress: () => api.get('/analytics/goals-progress').then((res) => res.data),
  getWorkoutGrowth: () => api.get('/analytics/workout-growth').then((res) => res.data),
  getNotifications: () => api.get('/analytics/notifications').then((res) => res.data),
  readNotification: (id: string) => api.post(`/analytics/notifications/${id}/read`).then((res) => res.data),
};
