import api from './axios';

export const dsaApi = {
  list: (params) => api.get('/dsa', { params }).then((r) => r.data.data),
  getBySlug: (slug) => api.get(`/dsa/${slug}`).then((r) => r.data.data),
  toggle: (slug, payload) => api.post(`/dsa/${slug}/toggle`, payload).then((r) => r.data.data),
  progress: () => api.get('/dsa/progress').then((r) => r.data.data),
};
