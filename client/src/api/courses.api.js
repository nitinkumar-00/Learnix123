import api from './axios';

export const coursesApi = {
  list: async (params = {}) => {
    const res = await api.get('/courses', { params });
    return res.data.data;
  },
  updateVideo: async (slug, payload) => {
    const res = await api.put(`/courses/${slug}/video`, payload);
    return res.data.data;
  },
};
