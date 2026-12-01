import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, BookOpen, StickyNote, Briefcase } from 'lucide-react';
import { progressApi } from '../api/progress.api';
import { roadmapsApi } from '../api/roadmaps.api';
import { skillsApi } from '../api/skills.api';
import { resumeApi } from '../api/resume.api';
import { notesApi } from '../api/notes.api';
import { eventsApi } from '../api/events.api';
import { getApiErrorMessage } from '../api/axios';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { statusBadgeVariant, formatDate } from '../utils/formatters';

const PLACEMENT_CATEGORIES = new Set([
  'Placement Preparation',
  'Aptitude',
  'Soft Skills',
  'CS Fundamentals',
]);

export default function PlacementPrepPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [state, setState] = useState({
    overview: null,
    placementRoadmap: null,
    placementSkills: [],
    latestAnalysis: null,
    interviewNotes: [],
    upcomingEvents: [],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, rmRes, skRes, anRes, noteRes, evRes] = await Promise.allSettled([
        progressApi.overview(),
        roadmapsApi.getBySlug('placement-preparation'),
        skillsApi.list(),
        resumeApi.listAnalyses(),
        notesApi.list({ category: 'Interview', limit: 5 }),
        eventsApi.list({ status: 'upcoming', limit: 4 }),
      ]);

      if (ovRes.status === 'rejected') throw ovRes.reason;

      const allSkills = skRes.status === 'fulfilled' ? skRes.value.skills || [] : [];
      const placementSkills = allSkills.filter((s) => PLACEMENT_CATEGORIES.has(s.category));
      const analyses = anRes.status === 'fulfilled' ? anRes.value.analyses || [] : [];

      setState({
        overview: ovRes.value.overview,
        placementRoadmap: rmRes.status === 'fulfilled' ? rmRes.value.roadmap : null,
        placementSkills,
        latestAnalysis: analyses[0] || null,
        interviewNotes: noteRes.status === 'fulfilled' ? noteRes.value.notes || [] : [],
        upcomingEvents: evRes.status === 'fulfilled' ? evRes.value.events || [] : [],
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load placement preparation overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <Loader label="Loading placement preparation hub..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  const { overview, placementRoadmap, placementSkills, latestAnalysis, interviewNotes, upcomingEvents } = state;

  // Authoritative readiness computation from real DB metrics
  const dsaScore = overview?.dsa?.percent || 0;
  const roadmapScore = placementRoadmap?.progress?.percent || 0;
  const resumeScore = latestAnalysis?.score || 0;
  const skillAvg = placementSkills.length
    ? Math.round(
        placementSkills.reduce((acc, s) => acc + (s.progress?.percent || 0), 0) / placementSkills.length
      )
    : 0;
  const readiness = Math.round((dsaScore + roadmapScore + resumeScore + skillAvg) / 4);

  return (
    <div className="space-y-6">
      <Card
        title="Placement & Career Readiness"
        subtitle="Aggregated live from your DSA topics, Placement Roadmap, Resume ATS score, and CS/Aptitude skills"
        action={
          <Badge variant={readiness >= 75 ? 'success' : readiness >= 40 ? 'info' : 'warning'}>
            {readiness}% Ready
          </Badge>
        }
      >
        <div className="space-y-4">
          <ProgressBar label="Overall Placement Readiness" value={readiness} size="lg" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div className="p-3 border border-slate-200 rounded-md bg-slate-50">
              <p className="text-xs text-slate-500">DSA Preparation</p>
              <p className="text-lg font-bold text-slate-900">{dsaScore}%</p>
              <Link to="/dsa" className="text-xs text-blue-600 hover:underline">Open DSA Prep</Link>
            </div>
            <div className="p-3 border border-slate-200 rounded-md bg-slate-50">
              <p className="text-xs text-slate-500">Placement Roadmap</p>
              <p className="text-lg font-bold text-slate-900">{roadmapScore}%</p>
              <Link to="/roadmaps/placement-preparation" className="text-xs text-blue-600 hover:underline">
                Open Checklist
              </Link>
            </div>
            <div className="p-3 border border-slate-200 rounded-md bg-slate-50">
              <p className="text-xs text-slate-500">Latest Resume Score</p>
              <p className="text-lg font-bold text-slate-900">
                {latestAnalysis ? `${latestAnalysis.score}/100` : 'Not Analyzed'}
              </p>
              <Link to="/resume" className="text-xs text-blue-600 hover:underline">Analyze Resume</Link>
            </div>
            <div className="p-3 border border-slate-200 rounded-md bg-slate-50">
              <p className="text-xs text-slate-500">CS, Aptitude & Soft Skills</p>
              <p className="text-lg font-bold text-slate-900">{skillAvg}%</p>
              <Link to="/skills" className="text-xs text-blue-600 hover:underline">Update Skills</Link>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Placement Track Steps"
          subtitle={placementRoadmap ? `${placementRoadmap.steps.length} structured milestones` : undefined}
          action={
            <Link to="/roadmaps/placement-preparation" className="text-xs font-medium text-blue-600 hover:underline">
              Manage Steps
            </Link>
          }
        >
          {placementRoadmap ? (
            <ul className="space-y-2.5">
              {placementRoadmap.steps.map((step) => (
                <li key={step.stepId} className="p-3 border border-slate-200 rounded-md flex items-start gap-2.5 text-sm">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      step.completed ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <p className={`font-medium ${step.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                      {step.order}. {step.title}
                    </p>
                    <p className="text-xs text-slate-500">{step.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Placement roadmap not seeded yet.</p>
          )}
        </Card>

        <Card
          title="Aptitude, CS Core & Soft Skills"
          action={
            <Link to="/skills" className="text-xs font-medium text-blue-600 hover:underline">
              Update Progress
            </Link>
          }
        >
          {placementSkills.length === 0 ? (
            <p className="text-sm text-slate-500">No placement skills configured.</p>
          ) : (
            <div className="space-y-3">
              {placementSkills.map((sk) => (
                <div key={sk._id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {sk.name} <span className="text-slate-400">({sk.category})</span>
                    </span>
                    <Badge variant={statusBadgeVariant(sk.progress?.status)}>
                      {sk.progress?.percent || 0}%
                    </Badge>
                  </div>
                  <ProgressBar value={sk.progress?.percent || 0} showPercent={false} size="sm" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Interview Preparation Notes"
          action={
            <Link to="/notes" className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1">
              <span>Open Notes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {interviewNotes.length === 0 ? (
            <div className="text-sm text-slate-500 space-y-2">
              <p>No &ldquo;Interview&rdquo; category notes created yet.</p>
              <Link to="/notes" className="inline-flex items-center gap-1.5 text-blue-600 hover:underline text-xs font-medium">
                <StickyNote className="w-3.5 h-3.5" />
                <span>Create interview prep notes (STAR stories, OS/DBMS cheat sheets)</span>
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {interviewNotes.map((n) => (
                <li key={n._id} className="py-2.5 text-sm">
                  <p className="font-medium text-slate-800">{n.title}</p>
                  <p className="text-xs text-slate-500">{n.subject}{n.topic ? ` • ${n.topic}` : ''}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Recommended Action Links"
          subtitle="Jump straight to core placement workflows"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <Link to="/problems" className="p-3 border border-slate-200 rounded-md hover:bg-slate-50 flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-blue-600" />
              <span>Coding Practice ({overview?.problems?.solvedCount || 0} solved)</span>
            </Link>
            <Link to="/resume" className="p-3 border border-slate-200 rounded-md hover:bg-slate-50 flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Resume ATS Check</span>
            </Link>
            <Link to="/events" className="p-3 border border-slate-200 rounded-md hover:bg-slate-50 flex items-center gap-2.5">
              <Briefcase className="w-4 h-4 text-blue-600" />
              <span>Upcoming Drives/Webinars ({upcomingEvents.length})</span>
            </Link>
            <Link to="/profile" className="p-3 border border-slate-200 rounded-md hover:bg-slate-50 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Update GitHub & Portfolio Links</span>
            </Link>
          </div>
          {upcomingEvents[0] && (
            <p className="mt-3 text-xs text-slate-500">
              Next upcoming event: <strong>{upcomingEvents[0].title}</strong> ({formatDate(upcomingEvents[0].startDate)})
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
