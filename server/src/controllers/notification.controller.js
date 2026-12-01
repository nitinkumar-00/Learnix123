const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const notificationService = require('../services/notification.service');

const listNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.listNotifications(req.user.id, req.query);
  return sendSuccess(res, { data, message: 'Notifications fetched' });
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const data = await notificationService.getUnreadCount(req.user.id);
  return sendSuccess(res, { data, message: 'Unread count fetched' });
});

const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markRead(req.user.id, req.params.id);
  return sendSuccess(res, { data: { notification }, message: 'Notification marked as read' });
});

const markAllRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAllRead(req.user.id);
  return sendSuccess(res, { data, message: 'All notifications marked as read' });
});

const deleteNotification = asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(req.user.id, req.params.id);
  return sendSuccess(res, { message: 'Notification deleted' });
});

module.exports = {
  listNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
  deleteNotification,
};
