import api from './axios';

export const resumeApi = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return api.post('/resume/upload', formData).then((r) => r.data.data);
  },
  analyze: (resumeId) => api.post(`/resume/analyze/${resumeId}`).then((r) => r.data.data),
  listResumes: () => api.get('/resume').then((r) => r.data.data),
  listAnalyses: () => api.get('/resume/analyses').then((r) => r.data.data),
  getAnalysis: (id) => api.get(`/resume/analyses/${id}`).then((r) => r.data.data),
  downloadReport: async (id, format = 'pdf') => {
    const res = await api.get(`/resume/analyses/${id}/download`, {
      params: { format },
      responseType: 'blob',
    });
    return res.data;
  },
  remove: (id) => api.delete(`/resume/${id}`).then((r) => r.data),
};
