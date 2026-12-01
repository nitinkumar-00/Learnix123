import api from './axios';

export const progressApi = {
  overview: () => api.get('/progress/overview').then((r) => r.data.data),
  activity: (range = 'week') => api.get('/progress/activity', { params: { range } }).then((r) => r.data.data),
  weeklySummary: () => api.get('/progress/summary/weekly').then((r) => r.data.data),
  monthlySummary: () => api.get('/progress/summary/monthly').then((r) => r.data.data),
};
