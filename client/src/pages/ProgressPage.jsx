import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Flame, Trophy, CheckCircle2, Code2 } from 'lucide-react';
import { progressApi } from '../api/progress.api';
import { getApiErrorMessage } from '../api/axios';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

export default function ProgressPage() {
  const [range, setRange] = useState('week'); // week | month
  const [overview, setOverview] = useState(null);
  const [series, setSeries] = useState([]);
  const [periodSummary, setPeriodSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProgress = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, actRes, sumRes] = await Promise.all([
        progressApi.overview(),
        progressApi.activity(range),
        range === 'month' ? progressApi.monthlySummary() : progressApi.weeklySummary(),
      ]);
      setOverview(ovRes.overview);
      setSeries(actRes.series || []);
      setPeriodSummary(sumRes.summary);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load progress analytics.'));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  if (loading) return <Loader label="Calculating your progress analytics..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadProgress} />;

  const diff = overview?.problems?.byDifficulty || {
    Easy: { solved: 0, total: 0 },
    Medium: { solved: 0, total: 0 },
    Hard: { solved: 0, total: 0 },
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Current Streak</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.streaks?.currentStreak || 0} days
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Longest: {overview?.streaks?.longestStreak || 0} days
              </p>
            </div>
            <Flame className="w-6 h-6 text-amber-500" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Problems Solved</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.problems?.solvedCount || 0} / {overview?.problems?.totalPublished || 0}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {overview?.problems?.acceptedSubmissions || 0} accepted submissions
              </p>
            </div>
            <Code2 className="w-6 h-6 text-blue-600" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Active Days (30d)</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.streaks?.activeDaysLast30 || 0}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Notes: {overview?.notes?.totalCount || 0} • Events: {overview?.events?.registeredCount || 0}
              </p>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Total Experience</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{overview?.totalXp || 0} XP</p>
              <p className="text-xs text-slate-500 mt-0.5">Authoritative server score</p>
            </div>
            <Trophy className="w-6 h-6 text-blue-600" />
          </div>
        </Card>
      </div>

      {/* Completion Bars + Difficulty Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Module Completion">
          <div className="space-y-4">
            <ProgressBar
              label={`DSA Topics (${overview?.dsa?.completedTopics || 0}/${overview?.dsa?.totalTopics || 0})`}
              value={overview?.dsa?.percent || 0}
            />
            <ProgressBar
              label={`Started Roadmaps (${overview?.roadmaps?.completedStepsAcrossStarted || 0}/${overview?.roadmaps?.totalStepsAcrossStarted || 0} steps)`}
              value={overview?.roadmaps?.percent || 0}
            />
            <ProgressBar
              label={`Skills (${overview?.skills?.completedCount || 0}/${overview?.skills?.totalSkills || 0} completed)`}
              value={overview?.skills?.percent || 0}
            />
          </div>
        </Card>

        <Card title="Problems Solved by Difficulty">
          <div className="space-y-4">
            {['Easy', 'Medium', 'Hard'].map((level) => {
              const item = diff[level] || { solved: 0, total: 0 };
              const pct = item.total > 0 ? Math.round((item.solved / item.total) * 100) : 0;
              return (
                <ProgressBar
                  key={level}
                  label={`${level} (${item.solved} / ${item.total})`}
                  value={pct}
                />
              );
            })}
          </div>
        </Card>
      </div>

      {/* Activity Chart */}
      <Card
        title="Daily Learning Activity"
        subtitle={
          periodSummary
            ? `${periodSummary.activeDays} active days • ${periodSummary.submissions} submissions • ${periodSummary.stepsCompleted} roadmap steps • ${periodSummary.notesCreated} notes`
            : undefined
        }
        action={
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setRange('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                range === 'week'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Weekly (7d)
            </button>
            <button
              type="button"
              onClick={() => setRange('month')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                range === 'month'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Monthly (30d)
            </button>
          </div>
        }
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="submissions" name="Submissions" fill="#2563eb" radius={[3, 3, 0, 0]} />
              <Bar dataKey="stepsCompleted" name="Roadmap Steps" fill="#059669" radius={[3, 3, 0, 0]} />
              <Bar dataKey="notesCreated" name="Notes Created" fill="#d97706" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
