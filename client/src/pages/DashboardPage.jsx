import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, ArrowRight, Calendar, Bell, Trophy, BookOpen, Map } from 'lucide-react';
import { progressApi } from '../api/progress.api';
import { problemsApi } from '../api/problems.api';
import { roadmapsApi } from '../api/roadmaps.api';
import { submissionsApi } from '../api/submissions.api';
import { eventsApi } from '../api/events.api';
import { notificationsApi } from '../api/notifications.api';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import {
  difficultyBadgeVariant,
  statusBadgeVariant,
  formatDate,
  formatDateTime,
} from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    overview: null,
    daily: null,
    recommendations: null,
    submissions: [],
    events: [],
    notifications: [],
    unreadCount: 0,
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, dailyRes, recRes, subRes, evRes, notifRes] = await Promise.allSettled([
        progressApi.overview(),
        problemsApi.daily(),
        roadmapsApi.recommendations(),
        submissionsApi.mine({ limit: 5 }),
        eventsApi.list({ status: 'upcoming', limit: 4 }),
        notificationsApi.list({ unreadOnly: 'true', limit: 5 }),
      ]);

      if (overviewRes.status === 'rejected') {
        throw overviewRes.reason;
      }

      setData({
        overview: overviewRes.value.overview,
        daily: dailyRes.status === 'fulfilled' ? dailyRes.value : null,
        recommendations: recRes.status === 'fulfilled' ? recRes.value : null,
        submissions: subRes.status === 'fulfilled' ? subRes.value.submissions || [] : [],
        events: evRes.status === 'fulfilled' ? evRes.value.events || [] : [],
        notifications: notifRes.status === 'fulfilled' ? notifRes.value.notifications || [] : [],
        unreadCount: notifRes.status === 'fulfilled' ? notifRes.value.unreadCount || 0 : 0,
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

  if (loading) return <Loader label="Loading your dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadDashboard} />;

  const { overview, daily, recommendations, submissions, events, notifications, unreadCount } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Welcome back, {user?.name}</h2>
          <p className="text-sm text-slate-600">Here is your daily learning and placement preparation snapshot.</p>
        </div>
        <Link
          to="/progress"
          className="text-sm font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
        >
          <span>Detailed Analytics</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Current Streak</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.streaks?.currentStreak || 0} days
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Best: {overview?.streaks?.longestStreak || 0} days
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">DSA Progress</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.dsa?.completedTopics || 0} / {overview?.dsa?.totalTopics || 0}
              </p>
            </div>
            <BookOpen className="w-5 h-5 text-blue-600" />
          </div>
          <ProgressBar value={overview?.dsa?.percent || 0} showPercent />
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Roadmap Progress</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.roadmaps?.completedStepsAcrossStarted || 0} steps
              </p>
            </div>
            <Map className="w-5 h-5 text-blue-600" />
          </div>
          <ProgressBar value={overview?.roadmaps?.percent || 0} showPercent />
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Problems Solved</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.problems?.solvedCount || 0} / {overview?.problems?.totalPublished || 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">{overview?.totalXp || 0} XP earned</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Daily Problem + Next Recommended Step */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Today's Daily Coding Problem"
          subtitle={daily ? `IST Date: ${daily.date}` : undefined}
          action={
            daily && (
              <Badge variant={daily.isSolved ? 'success' : 'info'}>
                {daily.isSolved ? 'Solved' : 'Pending'}
              </Badge>
            )
          }
        >
          {daily?.problem ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-base font-semibold text-slate-900">{daily.problem.title}</h4>
                <Badge variant={difficultyBadgeVariant(daily.problem.difficulty)}>
                  {daily.problem.difficulty}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(daily.problem.topicTags || []).map((tag) => (
                  <Badge key={tag} variant="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
              <div className="pt-2 flex items-center gap-3">
                <Link
                  to={`/problems/${daily.problem.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
                >
                  <span>{daily.isSolved ? 'Review Solution' : 'Solve Challenge'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/daily-problem" className="text-sm text-slate-600 hover:text-slate-900">
                  View History
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No daily problem available yet.</p>
          )}
        </Card>

        <Card
          title="Next Recommended Step"
          subtitle={
            recommendations?.preferences?.targetRole
              ? `Goal: ${recommendations.preferences.targetRole} (${recommendations.preferences.currentLevel})`
              : 'Personalize your learning path'
          }
        >
          {recommendations?.needsOnboarding ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Tell us your target career role and current experience level to get tailored roadmap recommendations.
              </p>
              <Link
                to="/roadmaps"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
              >
                <span>Set Target Role</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : recommendations?.nextStep ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{recommendations.nextStep.roadmap.title}</span>
                <span>{recommendations.nextStep.roadmap.percent}% done</span>
              </div>
              <h4 className="text-base font-semibold text-slate-900">
                {recommendations.nextStep.step.title}
              </h4>
              <p className="text-sm text-slate-600 line-clamp-2">
                {recommendations.nextStep.step.description}
              </p>
              <Link
                to={`/roadmaps/${recommendations.nextStep.roadmap.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
              >
                <span>Continue Roadmap</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : recommendations?.suggestedRoadmaps?.length ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Recommended track to start next: <strong>{recommendations.suggestedRoadmaps[0].title}</strong>
              </p>
              <Link
                to={`/roadmaps/${recommendations.suggestedRoadmaps[0].slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
              >
                <span>Explore Roadmap</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-500">All started roadmaps are complete. Explore more tracks!</p>
          )}
        </Card>
      </div>

      {/* Recent Submissions, Upcoming Events, Unread Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title="Recent Submissions"
          action={
            <Link to="/problems" className="text-xs font-medium text-blue-600 hover:underline">
              Practice All
            </Link>
          }
        >
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500">No submissions yet. Try solving today&apos;s problem!</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {submissions.map((sub) => (
                <li key={sub._id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <Link
                      to={`/problems/${sub.problem?.slug || ''}`}
                      className="font-medium text-slate-800 hover:text-blue-600 truncate block"
                    >
                      {sub.problem?.title || 'Problem'}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {sub.language} • {formatDateTime(sub.createdAt)}
                    </p>
                  </div>
                  <Badge variant={statusBadgeVariant(sub.status)}>{sub.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Upcoming Events"
          action={
            <Link to="/events" className="text-xs font-medium text-blue-600 hover:underline">
              All Events
            </Link>
          }
        >
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming events scheduled.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {events.map((ev) => (
                <li key={ev._id} className="py-2.5 flex items-start justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{ev.title}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDate(ev.startDate)} • {ev.mode}</span>
                    </p>
                  </div>
                  {ev.isRegistered && <Badge variant="success">Registered</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Unread Notifications"
          subtitle={`${unreadCount} unread`}
          action={
            <Link to="/notifications" className="text-xs font-medium text-blue-600 hover:underline">
              View All
            </Link>
          }
        >
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500">You&apos;re all caught up!</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <li key={n._id} className="py-2.5 text-sm">
                  <div className="flex items-start gap-2">
                    <Bell className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{n.title}</p>
                      <p className="text-xs text-slate-600 line-clamp-2">{n.message}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
