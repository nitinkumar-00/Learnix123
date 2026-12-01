import api from './axios';

export const submissionsApi = {
  run: (payload) => api.post('/submissions/run', payload).then((r) => r.data.data),
  submit: (payload) => api.post('/submissions/submit', payload).then((r) => r.data.data),
  mine: (params) => api.get('/submissions/mine', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/submissions/${id}`).then((r) => r.data.data),
};
