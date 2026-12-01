import api from './axios';

export const problemsApi = {
  list: (params) => api.get('/problems', { params }).then((r) => r.data.data),
  getBySlug: (slug) => api.get(`/problems/${slug}`).then((r) => r.data.data),
  daily: () => api.get('/problems/daily').then((r) => r.data.data),
  dailyHistory: (params) => api.get('/problems/daily/history', { params }).then((r) => r.data.data),
};
