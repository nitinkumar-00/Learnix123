import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle } from 'lucide-react';
import { problemsApi } from '../api/problems.api';
import { getApiErrorMessage } from '../api/axios';
import Badge from '../components/Badge';
import Table from '../components/Table';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { difficultyBadgeVariant } from '../utils/formatters';

export default function ProblemsListPage() {
  const [problems, setProblems] = useState([]);
  const [tags, setTags] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    difficulty: '',
    tag: '',
    status: '',
    page: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProblems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await problemsApi.list({
        page: filters.page,
        limit: 15,
        search: filters.search.trim() || undefined,
        difficulty: filters.difficulty || undefined,
        tag: filters.tag || undefined,
        status: filters.status || undefined,
      });
      setProblems(data.problems || []);
      setTags(data.tags || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load coding problems.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const columns = [
    {
      key: 'isSolved',
      header: 'Status',
      render: (row) =>
        row.isSolved ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-label="Solved" />
        ) : (
          <Circle className="w-5 h-5 text-slate-300" aria-label="Unsolved" />
        ),
    },
    {
      key: 'title',
      header: 'Problem',
      render: (row) => (
        <Link to={`/problems/${row.slug}`} className="font-medium text-blue-600 hover:underline">
          {row.title}
        </Link>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      render: (row) => (
        <Badge variant={difficultyBadgeVariant(row.difficulty)}>{row.difficulty}</Badge>
      ),
    },
    {
      key: 'topicTags',
      header: 'Topics',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {(row.topicTags || []).slice(0, 3).map((t) => (
            <Badge key={t} variant="neutral">{t}</Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'action',
      header: '',
      render: (row) => (
        <Link
          to={`/problems/${row.slug}`}
          className="px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-200 rounded-md hover:bg-blue-50"
        >
          Solve
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="text"
          value={filters.search}
          onChange={(e) => updateFilter('search', e.target.value)}
          placeholder="Search problem title or tag..."
          className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filters.difficulty}
          onChange={(e) => updateFilter('difficulty', e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
        <select
          value={filters.tag}
          onChange={(e) => updateFilter('tag', e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Topics</option>
          {tags.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Statuses</option>
          <option value="solved">Solved</option>
          <option value="unsolved">Unsolved</option>
        </select>
      </div>

      {loading ? (
        <Loader label="Loading coding problems..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchProblems} />
      ) : (
        <>
          <Table
            columns={columns}
            data={problems}
            emptyMessage="No problems match your filters."
          />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </>
      )}
    </div>
  );
}
