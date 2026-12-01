import api from './axios';

export const roadmapsApi = {
  list: (params) => api.get('/roadmaps', { params }).then((r) => r.data.data),
  getBySlug: (slug) => api.get(`/roadmaps/${slug}`).then((r) => r.data.data),
  start: (slug) => api.post(`/roadmaps/${slug}/start`).then((r) => r.data.data),
  toggleStep: (slug, stepId, payload) =>
    api.post(`/roadmaps/${slug}/steps/${stepId}/toggle`, payload).then((r) => r.data.data),
  recommendations: () => api.get('/roadmaps/recommendations/next').then((r) => r.data.data),
};
