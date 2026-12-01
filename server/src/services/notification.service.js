const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');

async function createNotificationSafe({ user, type, title, message, link = '', dedupeKey }) {
  try {
    const doc = {
      user,
      type,
      title,
      message,
      link,
    };
    if (dedupeKey) {
      doc.dedupeKey = dedupeKey;
    }
    const created = await Notification.create(doc);
    return { created: true, notification: created };
  } catch (err) {
    if (err.code === 11000) {
      return { created: false, notification: null };
    }
    throw err;
  }
}

async function listNotifications(userId, query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const filter = { user: userId };

  if (query.unreadOnly === 'true' || query.unread === 'true') {
    filter.isRead = false;
  }
  if (query.type) {
    filter.type = query.type;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getUnreadCount(userId) {
  const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
  return { unreadCount };
}

async function markRead(userId, notificationId) {
  const notif = await Notification.findById(notificationId);
  if (!notif) {
    throw ApiError.notFound('Notification not found');
  }
  if (notif.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have access to this notification');
  }

  if (!notif.isRead) {
    notif.isRead = true;
    notif.readAt = new Date();
    await notif.save();
  }
  return notif;
}

async function markAllRead(userId) {
  const result = await Notification.updateMany(
    { user: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return { modifiedCount: result.modifiedCount || 0 };
}

async function deleteNotification(userId, notificationId) {
  const notif = await Notification.findById(notificationId);
  if (!notif) {
    throw ApiError.notFound('Notification not found');
  }
  if (notif.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have permission to delete this notification');
  }
  await notif.deleteOne();
}

module.exports = {
  createNotificationSafe,
  listNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
  deleteNotification,
};
