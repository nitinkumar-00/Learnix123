import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/admin.api';
import { getApiErrorMessage } from '../../api/axios';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import EmptyState from '../../components/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export default function AdminActivityPage() {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.activity({ limit: 35 });
      setActivity(res.activity || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load activity feed.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  if (loading) return <Loader label="Loading activity feed..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadActivity} />;

  return (
    <Card
      title="Platform Activity Feed"
      subtitle="Latest student sign-ups, coding submissions, resume uploads, and event registrations"
      action={
        <button
          type="button"
          onClick={loadActivity}
          className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md hover:bg-slate-50"
        >
          Refresh
        </button>
      }
    >
      {activity.length === 0 ? (
        <EmptyState title="No recent activity recorded yet" />
      ) : (
        <ul className="divide-y divide-slate-200">
          {activity.map((item, idx) => (
            <li key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="info">{item.type.replace('_', ' ')}</Badge>
                  <span className="font-medium text-slate-900">{item.actor}</span>
                  {item.email && <span className="text-xs text-slate-500">({item.email})</span>}
                </div>
                <p className="text-slate-600 mt-1">{item.detail}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{formatDateTime(item.timestamp)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
