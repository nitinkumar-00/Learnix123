import api from './axios';

export const eventsApi = {
  list: (params) => api.get('/events', { params }).then((r) => r.data.data),
  mine: () => api.get('/events/mine').then((r) => r.data.data),
  getById: (id) => api.get(`/events/${id}`).then((r) => r.data.data),
  register: (id) => api.post(`/events/${id}/register`).then((r) => r.data.data),
  cancel: (id) => api.delete(`/events/${id}/register`).then((r) => r.data.data),
};
