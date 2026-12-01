import api from './axios';

export const skillsApi = {
  list: (params) => api.get('/skills', { params }).then((r) => r.data.data),
  updateProgress: (id, payload) => api.post(`/skills/${id}/progress`, payload).then((r) => r.data.data),
  recommendations: () => api.get('/skills/recommendations').then((r) => r.data.data),
};
