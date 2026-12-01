import api from './axios';

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data.data),
  unreadCount: () => api.get('/notifications/unread-count').then((r) => r.data.data),
  markRead: (id) => api.put(`/notifications/${id}/read`).then((r) => r.data.data),
  markAllRead: () => api.put('/notifications/read-all').then((r) => r.data.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};
