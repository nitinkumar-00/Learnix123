import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { getApiErrorMessage } from '../../api/axios';
import { useToast } from '../../hooks/useToast';
import Card from '../../components/Card';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';

export default function AdminOverviewPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningJobs, setRunningJobs] = useState(false);
  const [jobSummary, setJobSummary] = useState(null);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.stats();
      setStats(res.stats);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleRunJobs = async () => {
    setRunningJobs(true);
    try {
      const res = await adminApi.runJobs();
      setJobSummary(res.summary);
      showToast('Notification jobs executed');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not run notification jobs'), 'error');
    } finally {
      setRunningJobs(false);
    }
  };

  if (loading) return <Loader label="Loading admin overview..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadStats} />;

  const kpis = [
    ['Total Students', stats?.totalStudents ?? 0, '/admin/users'],
    ['Active Students Today', stats?.activeToday ?? 0, '/admin/activity'],
    ['Submissions Today', stats?.submissionsToday ?? 0, '/admin/activity'],
    ['Coding Problems', stats?.totalProblems ?? 0, '/admin/problems'],
    ['DSA Topics', stats?.totalDsaTopics ?? 0, '/admin/dsa'],
    ['Roadmaps', stats?.totalRoadmaps ?? 0, '/admin/roadmaps'],
    ['Skills', stats?.totalSkills ?? 0, '/admin/skills'],
    ['Events', stats?.totalEvents ?? 0, '/admin/events'],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Admin Dashboard</h2>
          <p className="text-sm text-slate-600">Manage users, coding challenges, curriculum content, and events.</p>
        </div>
        <button
          type="button"
          disabled={runningJobs}
          onClick={handleRunJobs}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 self-start"
        >
          <BellRing className="w-4 h-4" />
          <span>{runningJobs ? 'Running Jobs...' : 'Run Daily Notification Jobs'}</span>
        </button>
      </div>

      {jobSummary && (
        <Card title="Notification Job Execution Summary">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Daily Problem Alerts</p>
              <p className="font-semibold text-slate-900">{jobSummary.dailyProblemCreated ?? 0} sent</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Learning Reminders</p>
              <p className="font-semibold text-slate-900">{jobSummary.learningRemindersCreated ?? 0} sent</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Event Reminders</p>
              <p className="font-semibold text-slate-900">{jobSummary.eventAlertsCreated ?? 0} sent</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Roadmap Nudges</p>
              <p className="font-semibold text-slate-900">{jobSummary.roadmapRemindersCreated ?? 0} sent</p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(([label, val, to]) => (
          <Link
            key={label}
            to={to}
            className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm hover:border-blue-300"
          >
            <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{val}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
