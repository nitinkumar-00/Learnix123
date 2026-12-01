import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, ArrowRight, CheckCircle2 } from 'lucide-react';
import { problemsApi } from '../api/problems.api';
import { getApiErrorMessage } from '../api/axios';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Table from '../components/Table';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { difficultyBadgeVariant } from '../utils/formatters';

export default function DailyProblemPage() {
  const [daily, setDaily] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDaily = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dailyData, histData] = await Promise.all([
        problemsApi.daily(),
        problemsApi.dailyHistory({ days: 14 }),
      ]);
      setDaily(dailyData);
      setHistory(histData.history || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load daily coding problem.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  if (loading) return <Loader label="Loading today's coding challenge..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadDaily} />;

  const columns = [
    { key: 'date', header: 'Date (IST)', render: (row) => <span className="font-mono text-xs">{row.date}</span> },
    {
      key: 'problem',
      header: 'Problem',
      render: (row) => (
        <Link to={`/problems/${row.problem.slug}`} className="font-medium text-blue-600 hover:underline">
          {row.problem.title}
        </Link>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      render: (row) => (
        <Badge variant={difficultyBadgeVariant(row.problem.difficulty)}>{row.problem.difficulty}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.isSolved ? 'success' : 'neutral'}>
          {row.isSolved ? 'Solved' : 'Unsolved'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {daily?.problem && (
        <Card
          title="Today's Daily Challenge"
          subtitle={`Date: ${daily.date} (IST) ${daily.isExplicitlyScheduled ? '• Featured by Admin' : '• Daily Rotation'}`}
          action={
            <Badge variant={daily.isSolved ? 'success' : 'info'}>
              {daily.isSolved ? 'Completed Today' : 'Active Challenge'}
            </Badge>
          }
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <Flame className="w-5 h-5 text-amber-500" />
                <h3 className="text-lg font-bold text-slate-900">{daily.problem.title}</h3>
                <Badge variant={difficultyBadgeVariant(daily.problem.difficulty)}>
                  {daily.problem.difficulty}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(daily.problem.topicTags || []).map((t) => (
                  <Badge key={t} variant="neutral">{t}</Badge>
                ))}
              </div>
              {daily.problem.constraints && (
                <p className="text-xs text-slate-500 font-mono">Constraints: {daily.problem.constraints}</p>
              )}
            </div>

            <Link
              to={`/problems/${daily.problem.slug}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 shrink-0"
            >
              {daily.isSolved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Open Workspace</span>
                </>
              ) : (
                <>
                  <span>Solve Daily Problem</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Link>
          </div>
        </Card>
      )}

      <div>
        <h3 className="text-base font-semibold text-slate-900 mb-3">Recent Daily Problem History (Last 14 Days)</h3>
        <Table columns={columns} data={history} keyField="date" emptyMessage="No history available yet." />
      </div>
    </div>
  );
}
