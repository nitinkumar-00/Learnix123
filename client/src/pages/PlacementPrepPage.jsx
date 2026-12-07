import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronUp,
  FileText,
  GraduationCap,
  HelpCircle,
  Link2,
  PlayCircle,
  RotateCcw,
  StickyNote,
} from 'lucide-react';
import { coursesApi } from '../api/courses.api';
import { progressApi } from '../api/progress.api';
import { resumeApi } from '../api/resume.api';
import { notesApi } from '../api/notes.api';
import { eventsApi } from '../api/events.api';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import MarkdownRenderer from '../components/MarkdownRenderer';
import YouTubeEmbed from '../components/YouTubeEmbed';
import { formatDate } from '../utils/formatters';

export default function PlacementPrepPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [expandedQuestionIdx, setExpandedQuestionIdx] = useState(0);

  const [meta, setMeta] = useState({
    overview: null,
    latestAnalysis: null,
    interviewNotes: [],
    upcomingEvents: [],
  });

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [videoInput, setVideoInput] = useState('');
  const [saveScope, setSaveScope] = useState('personal');
  const [savingVideo, setSavingVideo] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [courseRes, ovRes, anRes, noteRes, evRes] = await Promise.allSettled([
        coursesApi.list({ section: 'placement' }),
        progressApi.overview(),
        resumeApi.listAnalyses(),
        notesApi.list({ category: 'Interview', limit: 4 }),
        eventsApi.list({ status: 'upcoming', limit: 3 }),
      ]);

      if (courseRes.status === 'rejected') throw courseRes.reason;

      const list = courseRes.value.courses || [];
      setCourses(list);
      setSelectedSlug((prev) =>
        prev && list.some((c) => c.slug === prev) ? prev : list[0]?.slug || ''
      );

      const analyses = anRes.status === 'fulfilled' ? anRes.value.analyses || [] : [];
      setMeta({
        overview: ovRes.status === 'fulfilled' ? ovRes.value.overview : null,
        latestAnalysis: analyses[0] || null,
        interviewNotes: noteRes.status === 'fulfilled' ? noteRes.value.notes || [] : [],
        upcomingEvents: evRes.status === 'fulfilled' ? evRes.value.events || [] : [],
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load placement preparation courses.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCourse = courses.find((c) => c.slug === selectedSlug) || courses[0] || null;

  const openVideoEditor = () => {
    if (!activeCourse) return;
    setVideoInput(activeCourse.videoUrl || '');
    setSaveScope(isAdmin ? 'global' : 'personal');
    setLinkModalOpen(true);
  };

  const handleSaveVideoLink = async (e) => {
    e.preventDefault();
    if (!activeCourse) return;
    setSavingVideo(true);
    try {
      const res = await coursesApi.updateVideo(activeCourse.slug, {
        videoUrl: videoInput.trim(),
        scope: saveScope,
      });
      setCourses((prev) =>
        prev.map((c) => (c.slug === activeCourse.slug ? res.course : c))
      );
      setLinkModalOpen(false);
      showToast(res.course.videoUrl ? 'YouTube video course saved!' : 'Reset to default video');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update video link'), 'error');
    } finally {
      setSavingVideo(false);
    }
  };

  const handleResetVideo = async () => {
    if (!activeCourse) return;
    setSavingVideo(true);
    try {
      const res = await coursesApi.updateVideo(activeCourse.slug, {
        videoUrl: '',
        scope: 'personal',
      });
      setCourses((prev) =>
        prev.map((c) => (c.slug === activeCourse.slug ? res.course : c))
      );
      setLinkModalOpen(false);
      showToast('Restored default course playlist');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not reset link'), 'error');
    } finally {
      setSavingVideo(false);
    }
  };

  if (loading) return <Loader label="Loading Placement Preparation Guide..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  const { overview, latestAnalysis, interviewNotes, upcomingEvents } = meta;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Guided Placement Preparation &amp; Video Courses</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Concept Guides, Interview Playbooks &amp; Full YouTube Courses
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl">
            Watch complete core CS, OOPs, Aptitude &amp; interview preparation courses right inside Learnix, study detailed
            architecture notes, and review top interviewer Q&amp;As. You can also set your own YouTube link for any track.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/dsa"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs sm:text-sm font-medium bg-blue-600 text-white hover:bg-blue-700"
          >
            <BookOpen className="w-4 h-4" />
            <span>Open DSA Sheet</span>
          </Link>
          <Link
            to="/resume"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs sm:text-sm font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
          >
            <FileText className="w-4 h-4" />
            <span>{latestAnalysis ? `Resume ATS: ${latestAnalysis.score}/100` : 'Analyze Resume'}</span>
          </Link>
        </div>
      </div>

      {/* Track List & Course Guide Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-2.5">
          <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Placement Tracks ({courses.length})
          </p>
          {courses.map((course) => {
            const active = course.slug === activeCourse?.slug;
            return (
              <button
                key={course.slug}
                type="button"
                onClick={() => {
                  setSelectedSlug(course.slug);
                  setExpandedQuestionIdx(0);
                }}
                className={`w-full text-left p-4 rounded-lg border transition-colors ${
                  active
                    ? 'bg-blue-50/70 border-blue-300 shadow-sm'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                    {course.category}
                  </span>
                  {course.videoUrl && (
                    <Badge variant="info" className="text-[10px]">
                      <PlayCircle className="w-3 h-3 mr-1" />
                      Video Course
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900 leading-snug">
                  {course.title}
                </p>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                  {course.summary}
                </p>
              </button>
            );
          })}
        </div>

        {activeCourse && (
          <div className="lg:col-span-8 space-y-6">
            <Card
              title={activeCourse.title}
              subtitle={`${activeCourse.instructor}${activeCourse.durationLabel ? ` · ${activeCourse.durationLabel}` : ''}`}
              action={
                <button
                  type="button"
                  onClick={openVideoEditor}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{activeCourse.videoUrl ? 'Change Video Link' : 'Add YouTube Link'}</span>
                </button>
              }
            >
              <div className="space-y-3">
                <YouTubeEmbed
                  url={activeCourse.videoUrl}
                  title={activeCourse.title}
                  emptyHint="Paste any full YouTube video course or playlist link using 'Add YouTube Link' above to play it directly inside Learnix."
                />
                {activeCourse.isPersonalOverride && (
                  <p className="text-xs text-blue-600 font-medium">
                    Using your custom saved video/playlist link for this track.
                  </p>
                )}
              </div>
            </Card>

            <Card
              title="Detailed Concept Guide & Round Strategy"
              subtitle="Study the core explanations, architecture comparisons, edge cases, and interview framing"
            >
              <MarkdownRenderer content={activeCourse.guideContent || activeCourse.summary} />
            </Card>

            {activeCourse.keyQuestions?.length > 0 && (
              <Card
                title="Most Asked Interview Questions & Model Answers"
                subtitle="Review concise answers to high-frequency placement interview questions"
              >
                <div className="space-y-3">
                  {activeCourse.keyQuestions.map((qa, idx) => {
                    const isOpen = expandedQuestionIdx === idx;
                    return (
                      <div
                        key={qa.question}
                        className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50/60"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedQuestionIdx(isOpen ? -1 : idx)}
                          className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <HelpCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900">
                                {qa.question}
                              </p>
                              {qa.tag && (
                                <span className="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                                  {qa.tag}
                                </span>
                              )}
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t border-slate-200 bg-white text-sm text-slate-700 leading-relaxed">
                            {qa.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Career Toolkit Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-3 shadow-sm">
          <div>
            <p className="text-xs text-slate-500">Coding Readiness</p>
            <p className="text-base font-bold text-slate-900 mt-0.5">
              {overview?.problems?.solvedCount || 0} Problems Solved
            </p>
            <Link
              to="/problems"
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              <span>Practice Coding</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <Briefcase className="w-6 h-6 text-blue-600 shrink-0" />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-3 shadow-sm">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Interview Revision Notes</p>
            <p className="text-base font-bold text-slate-900 mt-0.5 truncate">
              {interviewNotes.length} Saved Interview Notes
            </p>
            <Link
              to="/notes"
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              <span>Open Notes Notebook</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <StickyNote className="w-6 h-6 text-blue-600 shrink-0" />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-3 shadow-sm">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Campus Drives &amp; Contests</p>
            <p className="text-base font-bold text-slate-900 mt-0.5 truncate">
              {upcomingEvents[0]
                ? `${upcomingEvents[0].title} (${formatDate(upcomingEvents[0].startDate)})`
                : 'No upcoming events'}
            </p>
            <Link
              to="/events"
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              <span>View Campus Events</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <FileText className="w-6 h-6 text-blue-600 shrink-0" />
        </div>
      </div>

      {/* Add / Update YouTube Link Modal */}
      <Modal
        isOpen={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title={`Embed YouTube Course: ${activeCourse?.category || ''}`}
      >
        <form onSubmit={handleSaveVideoLink} className="space-y-4">
          <FormField
            label="YouTube Video or Playlist URL"
            htmlFor="placement-video-url"
            hint="Supports YouTube watch + playlist links (youtube.com/watch?v=...&list=...) or single video links (youtu.be/...)"
          >
            <input
              id="placement-video-url"
              type="url"
              value={videoInput}
              onChange={(e) => setVideoInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=...&list=..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>

          {isAdmin && (
            <FormField label="Save Scope">
              <select
                value={saveScope}
                onChange={(e) => setSaveScope(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                <option value="global">Update for all students (Global Default)</option>
                <option value="personal">Save for my account only</option>
              </select>
            </FormField>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {activeCourse?.isPersonalOverride ? (
              <button
                type="button"
                disabled={savingVideo}
                onClick={handleResetVideo}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingVideo}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {savingVideo ? 'Saving...' : 'Save & Embed'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
