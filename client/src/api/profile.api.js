import api from './axios';

export const profileApi = {
  get: () => api.get('/profile').then((r) => r.data.data),
  update: (payload) => api.put('/profile', payload).then((r) => r.data.data),
  summary: () => api.get('/profile/summary').then((r) => r.data.data),
};
