import api from './axios';

export const notesApi = {
  list: (params) => api.get('/notes', { params }).then((r) => r.data.data),
  subjects: () => api.get('/notes/subjects').then((r) => r.data.data),
  create: (payload) => api.post('/notes', payload).then((r) => r.data.data),
  update: (id, payload) => api.put(`/notes/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/notes/${id}`).then((r) => r.data),
};
