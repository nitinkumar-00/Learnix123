import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, CheckCircle2, Circle } from 'lucide-react';
import { dsaApi } from '../api/dsa.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { difficultyBadgeVariant } from '../utils/formatters';

export default function DsaTopicsPage() {
  const { showToast } = useToast();
  const [topics, setTopics] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState('');
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listData, progData] = await Promise.all([
        dsaApi.list({
          difficultyLevel: difficultyFilter || undefined,
          search: search.trim() || undefined,
        }),
        dsaApi.progress(),
      ]);
      const list = listData.topics || [];
      setTopics(list);
      setSummary(progData.summary);
      if (list.length > 0 && (!selectedSlug || !list.some((t) => t.slug === selectedSlug))) {
        setSelectedSlug(list[0].slug);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load DSA topics.'));
    } finally {
      setLoading(false);
    }
  }, [difficultyFilter, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggle = async (slug, payload) => {
    const key = payload.subtopicId || slug;
    setTogglingId(key);
    try {
      const res = await dsaApi.toggle(slug, payload);
      const updated = res.topic;
      setTopics((prev) => prev.map((t) => (t.slug === slug ? updated : t)));
      const progRes = await dsaApi.progress();
      setSummary(progRes.summary);
      showToast('DSA progress updated');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update DSA progress'), 'error');
    } finally {
      setTogglingId('');
    }
  };

  const selectedTopic = topics.find((t) => t.slug === selectedSlug) || topics[0] || null;

  return (
    <div className="space-y-6">
      <Card
        title="DSA Preparation Tracker"
        subtitle="Master core data structures and algorithms topic by topic"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <ProgressBar
              label={`Overall DSA Completion (${summary?.completedSubtopics || 0}/${summary?.totalSubtopics || 0} subtopics)`}
              value={summary?.percent || 0}
              size="lg"
            />
          </div>
          <div className="text-sm text-slate-600 md:text-right">
            <strong className="text-slate-900">{summary?.completedTopics || 0}</strong> of{' '}
            <strong className="text-slate-900">{summary?.totalTopics || 0}</strong> topics completed
          </div>
        </div>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search DSA topics..."
          className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {loading ? (
        <Loader label="Loading DSA topics..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchData} />
      ) : topics.length === 0 ? (
        <EmptyState title="No DSA topics match your filter" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="space-y-2.5">
            {topics.map((topic) => {
              const active = selectedTopic?.slug === topic.slug;
              return (
                <button
                  key={topic._id}
                  type="button"
                  onClick={() => setSelectedSlug(topic.slug)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors ${
                    active
                      ? 'bg-blue-50 border-blue-300'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-semibold text-sm text-slate-900">
                      {topic.order}. {topic.title}
                    </span>
                    <Badge variant={difficultyBadgeVariant(topic.difficultyLevel)}>
                      {topic.difficultyLevel}
                    </Badge>
                  </div>
                  <ProgressBar value={topic.progress.completionPercent} size="sm" />
                </button>
              );
            })}
          </div>

          {selectedTopic && (
            <div className="lg:col-span-2">
              <Card
                title={`${selectedTopic.order}. ${selectedTopic.title}`}
                subtitle={selectedTopic.description}
                action={
                  <button
                    type="button"
                    disabled={togglingId === selectedTopic.slug}
                    onClick={() =>
                      handleToggle(selectedTopic.slug, {
                        completed: !selectedTopic.progress.completed,
                      })
                    }
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                      selectedTopic.progress.completed
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                    } disabled:opacity-50`}
                  >
                    {selectedTopic.progress.completed ? 'Completed (Undo)' : 'Mark Topic Complete'}
                  </button>
                }
              >
                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-3">
                      Subtopics Checklist ({selectedTopic.progress.completedSubtopicsCount}/
                      {selectedTopic.progress.totalSubtopics})
                    </h4>
                    <div className="space-y-2">
                      {selectedTopic.subtopics.map((sub) => (
                        <button
                          key={sub._id}
                          type="button"
                          disabled={togglingId === sub._id}
                          onClick={() =>
                            handleToggle(selectedTopic.slug, {
                              subtopicId: sub._id,
                              completed: !sub.completed,
                            })
                          }
                          className="w-full text-left p-3 rounded-md border border-slate-200 hover:bg-slate-50 flex items-start gap-3 disabled:opacity-60"
                        >
                          {sub.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <p
                              className={`text-sm font-medium ${
                                sub.completed ? 'line-through text-slate-500' : 'text-slate-900'
                              }`}
                            >
                              {sub.title}
                            </p>
                            {sub.description && (
                              <p className="text-xs text-slate-500 mt-0.5">{sub.description}</p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-3">Curated Study Resources</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(selectedTopic.resources || []).map((res, i) => (
                        <a
                          key={i}
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-3 rounded-md border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 flex items-center justify-between gap-2 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800 truncate">{res.title}</p>
                            <span className="text-xs text-slate-500 uppercase">{res.type}</span>
                          </div>
                          <ExternalLink className="w-4 h-4 text-blue-600 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
