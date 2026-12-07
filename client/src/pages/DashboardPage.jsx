import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  Flame,
  Pin,
  Plus,
  X,
} from 'lucide-react';
import { progressApi } from '../api/progress.api';
import { problemsApi } from '../api/problems.api';
import { roadmapsApi } from '../api/roadmaps.api';
import { dsaApi } from '../api/dsa.api';
import { skillsApi } from '../api/skills.api';
import { profileApi } from '../api/profile.api';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function buildDonutSegments(easy, medium, hard) {
  const totalSolved = easy + medium + hard;
  const radius = 36;
  const circumference = 2 * Math.PI * radius;

  if (totalSolved <= 0) {
    return { radius, circumference, segments: [] };
  }

  const raw = [
    { key: 'easy', count: easy, color: '#22c55e' },
    { key: 'medium', count: medium, color: '#f59e0b' },
    { key: 'hard', count: hard, color: '#ef4444' },
  ].filter((item) => item.count > 0);

  let offsetAcc = 0;
  const segments = raw.map((item) => {
    const length = (item.count / totalSolved) * circumference;
    const seg = {
      ...item,
      dashArray: `${Math.max(2, length - 2)} ${circumference}`,
      dashOffset: -offsetAcc,
    };
    offsetAcc += length;
    return seg;
  });

  return { radius, circumference, segments };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [savingPins, setSavingPins] = useState(false);

  const [data, setData] = useState({
    overview: null,
    daily: null,
    recommendations: null,
    dsaTopics: [],
    roadmaps: [],
    skills: [],
    pinnedSubjects: [],
    activity14: [],
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, dailyRes, recRes, dsaRes, rmRes, skRes, profRes, actRes] =
        await Promise.allSettled([
          progressApi.overview(),
          problemsApi.daily(),
          roadmapsApi.recommendations(),
          dsaApi.list(),
          roadmapsApi.list(),
          skillsApi.list(),
          profileApi.get(),
          progressApi.activity('month'),
        ]);

      if (ovRes.status === 'rejected') {
        throw ovRes.reason;
      }

      const series = actRes.status === 'fulfilled' ? actRes.value.series || [] : [];

      setData({
        overview: ovRes.value.overview,
        daily: dailyRes.status === 'fulfilled' ? dailyRes.value : null,
        recommendations: recRes.status === 'fulfilled' ? recRes.value : null,
        dsaTopics: dsaRes.status === 'fulfilled' ? dsaRes.value.topics || [] : [],
        roadmaps: rmRes.status === 'fulfilled' ? rmRes.value.roadmaps || [] : [],
        skills: skRes.status === 'fulfilled' ? skRes.value.skills || [] : [],
        pinnedSubjects:
          profRes.status === 'fulfilled' ? profRes.value.profile?.pinnedSubjects || [] : [],
        activity14: series.slice(-14),
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleTogglePin = async (subject) => {
    const exists = data.pinnedSubjects.some(
      (p) => p.slug === subject.slug && p.kind === subject.kind
    );
    const nextPinned = exists
      ? data.pinnedSubjects.filter((p) => !(p.slug === subject.slug && p.kind === subject.kind))
      : [...data.pinnedSubjects, subject];

    setSavingPins(true);
    try {
      const res = await profileApi.update({ pinnedSubjects: nextPinned });
      setData((prev) => ({
        ...prev,
        pinnedSubjects: res.profile?.pinnedSubjects || nextPinned,
      }));
      showToast(exists ? `Unpinned ${subject.title}` : `Pinned ${subject.title}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update pinned subjects'), 'error');
    } finally {
      setSavingPins(false);
    }
  };

  if (loading) return <Loader label="Loading your dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadDashboard} />;

  const {
    overview,
    daily,
    recommendations,
    dsaTopics,
    roadmaps,
    skills,
    pinnedSubjects,
    activity14,
  } = data;

  const activeRoadmap =
    roadmaps.find((r) => r.progress?.started && !r.progress?.completedAt) || roadmaps[0] || null;
  const totalWeeks = activeRoadmap?.estimatedWeeks || Math.max(1, dsaTopics.length);
  const completedRatio = (overview?.roadmaps?.percent || overview?.dsa?.percent || 0) / 100;
  const currentWeek = Math.min(totalWeeks, Math.max(1, Math.ceil(completedRatio * totalWeeks) || 1));
  const nextTopicObj =
    dsaTopics.find((t) => !t.progress?.completed) || dsaTopics[0] || null;
  const nextUpLabel =
    recommendations?.nextStep?.step?.title || nextTopicObj?.title || 'Arrays';
  const roadmapPercent = overview?.roadmaps?.percent || overview?.dsa?.percent || 0;
  const openRoadmapHref = recommendations?.nextStep?.roadmap?.slug
    ? `/roadmaps/${recommendations.nextStep.roadmap.slug}`
    : activeRoadmap?.slug
      ? `/roadmaps/${activeRoadmap.slug}`
      : '/roadmaps';

  const todayTasks = dsaTopics.slice(0, 6).map((topic) => {
    const doneCount = topic.progress?.completedSubtopicsCount || 0;
    const totalCount = topic.progress?.totalSubtopics || 0;
    const status = topic.progress?.completed
      ? 'Completed'
      : doneCount > 0
        ? 'In progress'
        : 'Not started';
    const estimatedHrs = Math.max(2, totalCount || 3);
    return {
      id: topic._id,
      title: topic.title,
      meta: `${estimatedHrs} hrs`,
      status,
      to: '/dsa',
    };
  });

  const easySolved = overview?.problems?.byDifficulty?.Easy?.solved || 0;
  const mediumSolved = overview?.problems?.byDifficulty?.Medium?.solved || 0;
  const hardSolved = overview?.problems?.byDifficulty?.Hard?.solved || 0;
  const totalSolved = overview?.problems?.solvedCount || 0;
  const donut = buildDonutSegments(easySolved, mediumSolved, hardSolved);

  const heatmapCells =
    activity14.length >= 14
      ? activity14
      : [
          ...Array.from({ length: 14 - activity14.length }, (_, idx) => ({
            date: `pad-${idx}`,
            totalActions: 0,
          })),
          ...activity14,
        ];

  const availableSubjects = [
    ...dsaTopics.map((t) => ({
      slug: t.slug,
      title: t.title,
      kind: 'dsa',
      subtitle: `${t.difficultyLevel} · ${t.progress?.completionPercent || 0}% done`,
      to: '/dsa',
    })),
    ...roadmaps.map((r) => ({
      slug: r.slug,
      title: r.title,
      kind: 'roadmap',
      subtitle: `${r.category} · ${r.estimatedWeeks}w`,
      to: `/roadmaps/${r.slug}`,
    })),
    ...skills.slice(0, 8).map((s) => ({
      slug: s.slug,
      title: s.name,
      kind: 'skill',
      subtitle: s.category,
      to: '/skills',
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            {getGreeting()}, {user?.name}.
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Week {currentWeek} of {totalWeeks} on your roadmap · next up:{' '}
            <span className="text-slate-900 font-medium">{nextUpLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <span className="text-xs font-medium text-slate-500">
            Roadmap {roadmapPercent}%
          </span>
          <Link
            to={openRoadmapHref}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 shadow-sm"
          >
            <span>Open roadmap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Pinned Subjects */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Pin className="w-4 h-4 text-slate-500" />
                <span>Pinned subjects</span>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Pin subject</span>
              </button>
            </div>

            {pinnedSubjects.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl py-10 px-6 text-center shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3 text-slate-500">
                  <Pin className="w-4 h-4" />
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  No pinned subjects yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Pin the subjects you want quick access to this week.
                </p>
                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Pin subject</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pinnedSubjects.map((sub) => (
                  <div
                    key={`${sub.kind}-${sub.slug}`}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3 hover:border-blue-300 transition-colors shadow-sm"
                  >
                    <Link to={sub.to} className="min-w-0 flex-1 group">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-600">
                        {sub.kind}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 truncate mt-0.5">
                        {sub.title}
                      </p>
                      {sub.subtitle && (
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {sub.subtitle}
                        </p>
                      )}
                    </Link>
                    <button
                      type="button"
                      disabled={savingPins}
                      onClick={() => handleTogglePin(sub)}
                      aria-label={`Unpin ${sub.title}`}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Today's Tasks */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <BookOpen className="w-4 h-4 text-slate-500" />
                <span>Today&apos;s tasks</span>
              </div>
              <Link
                to="/dsa"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 shadow-sm">
              {todayTasks.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">
                  No DSA modules scheduled yet.
                </p>
              ) : (
                todayTasks.map((task) => {
                  const dotColor =
                    task.status === 'Completed'
                      ? 'bg-emerald-500'
                      : task.status === 'In progress'
                        ? 'bg-blue-600'
                        : 'bg-slate-400';
                  return (
                    <Link
                      key={task.id}
                      to={task.to}
                      className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors group"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                          <Clock className="w-3 h-3" />
                          <span>{task.meta}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 border border-slate-200 text-slate-700">
                          <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                          <span>{task.status}</span>
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Right Sidebar Stats Column */}
        <div className="lg:col-span-4 space-y-5">
          {/* Solved Progress Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Solved Progress
            </h3>
            <div className="flex items-center gap-6">
              <div className="relative w-[92px] h-[92px] shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 92 92">
                  <circle
                    cx="46"
                    cy="46"
                    r={donut.radius}
                    fill="none"
                    className="stroke-slate-200"
                    strokeWidth="7"
                  />
                  {donut.segments.map((seg) => (
                    <circle
                      key={seg.key}
                      cx="46"
                      cy="46"
                      r={donut.radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold text-slate-900 leading-none">
                    {totalSolved}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    solved
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Easy
                  </span>
                  <span className="font-semibold text-slate-900">{easySolved}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Medium
                  </span>
                  <span className="font-semibold text-slate-900">{mediumSolved}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Hard
                  </span>
                  <span className="font-semibold text-slate-900">{hardSolved}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Problem of the Day Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span>Problem of the Day</span>
              </div>
              {daily?.problem && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 lowercase">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      daily.problem.difficulty === 'Hard'
                        ? 'bg-rose-500'
                        : daily.problem.difficulty === 'Medium'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                  />
                  <span>{daily.problem.difficulty}</span>
                </span>
              )}
            </div>

            {daily?.problem ? (
              <>
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    {daily.problem.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {(daily.problem.topicTags || [])[0] || 'DSA Challenge'}
                  </p>
                </div>

                <Link
                  to={`/problems/${daily.problem.slug}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                >
                  <span>{daily.isSolved ? 'Review daily problem' : 'Open daily problem'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                No daily problem scheduled yet.
              </p>
            )}
          </div>

          {/* Streak Card with 14-day Heatmap */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Flame className="w-4 h-4 text-amber-500" />
                <span>Streak</span>
              </div>
              <span className="text-xs text-slate-500">
                Best: {overview?.streaks?.longestStreak || 0}d
              </span>
            </div>

            <p className="text-2xl font-bold text-slate-900 tracking-tight">
              {overview?.streaks?.currentStreak || 0} days
            </p>

            <div className="grid grid-cols-7 gap-2 pt-1">
              {heatmapCells.map((cell) => {
                const active = (cell.totalActions || 0) > 0;
                return (
                  <div
                    key={cell.date}
                    title={
                      cell.date.startsWith('pad-')
                        ? 'Inactive day'
                        : `${cell.date}: ${cell.totalActions} actions`
                    }
                    className={`h-6 rounded-md border transition-colors ${
                      active
                        ? 'bg-emerald-500 border-emerald-600'
                        : 'bg-slate-100 border-slate-200'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Pin Subject Picker Modal */}
      <Modal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title="Pin Subjects to Dashboard"
        size="lg"
      >
        <p className="text-xs text-slate-500 mb-4">
          Select DSA topics, learning roadmaps, or skills you want pinned for quick access this week.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[55vh] overflow-y-auto pr-1">
          {availableSubjects.map((item) => {
            const isPinned = pinnedSubjects.some(
              (p) => p.slug === item.slug && p.kind === item.kind
            );
            return (
              <button
                key={`${item.kind}-${item.slug}`}
                type="button"
                disabled={savingPins}
                onClick={() => handleTogglePin(item)}
                className={`p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                  isPinned
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                    {item.kind}
                  </span>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {item.subtitle}
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-600 shrink-0">
                  {isPinned ? 'Pinned ✓' : '+ Pin'}
                </span>
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
