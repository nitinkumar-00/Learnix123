import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Check, Trash2, Bell } from 'lucide-react';
import { notificationsApi } from '../api/notifications.api';
import { getApiErrorMessage } from '../api/axios';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { formatDateTime } from '../utils/formatters';

export default function NotificationsPage() {
  const { refreshUnreadCount } = useNotifications();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await notificationsApi.list({
        page,
        limit: 15,
        unreadOnly: unreadOnly ? 'true' : undefined,
      });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount ?? 0);
      setPagination(data.pagination || { page: 1, totalPages: 1 });
      refreshUnreadCount();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly, refreshUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    setBusyId(id);
    try {
      await notificationsApi.markRead(id);
      await loadNotifications();
      showToast('Notification marked as read');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update notification'), 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleMarkAllRead = async () => {
    setBusyId('all');
    try {
      await notificationsApi.markAllRead();
      await loadNotifications();
      showToast('All notifications marked as read');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to mark all read'), 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await notificationsApi.remove(id);
      await loadNotifications();
      showToast('Notification removed');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete notification'), 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(false);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-md text-sm font-medium ${
              !unreadOnly
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            All Notifications
          </button>
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(true);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-md text-sm font-medium ${
              unreadOnly
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={busyId === 'all'}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {loading ? (
        <Loader label="Loading notifications..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadNotifications} />
      ) : notifications.length === 0 ? (
        <EmptyState
          title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
          description="Daily problem alerts, streak reminders, and event updates will appear here."
        />
      ) : (
        <Card>
          <ul className="divide-y divide-slate-200">
            {notifications.map((n) => (
              <li
                key={n._id}
                className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  !n.isRead ? 'bg-blue-50/30 -mx-5 px-5' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell className={`w-4 h-4 shrink-0 mt-1 ${n.isRead ? 'text-slate-400' : 'text-blue-600'}`} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{n.title}</span>
                      <Badge variant={n.isRead ? 'neutral' : 'info'}>{n.type.replace('_', ' ')}</Badge>
                      {!n.isRead && <span className="text-xs font-medium text-blue-600">Unread</span>}
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                      <span>{formatDateTime(n.createdAt)}</span>
                      {n.link && (
                        <Link to={n.link} className="text-blue-600 hover:underline font-medium">
                          Open Link →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {!n.isRead && (
                    <button
                      type="button"
                      disabled={busyId === n._id}
                      onClick={() => handleMarkRead(n._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === n._id}
                    onClick={() => handleDelete(n._id)}
                    aria-label="Delete notification"
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </Card>
      )}
    </div>
  );
}
