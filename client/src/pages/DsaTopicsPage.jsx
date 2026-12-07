import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  BookOpen,
  Code2,
  BookmarkPlus,
  Copy,
  Check,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ArrowRight,
  PlayCircle,
  Link2,
} from 'lucide-react';
import { dsaApi } from '../api/dsa.api';
import { coursesApi } from '../api/courses.api';
import { notesApi } from '../api/notes.api';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import MarkdownRenderer from '../components/MarkdownRenderer';
import YouTubeEmbed from '../components/YouTubeEmbed';
import { difficultyBadgeVariant } from '../utils/formatters';

const DEFAULT_STRIVER_DSA_URL =
  'https://www.youtube.com/watch?v=EAR7De6Goz4&list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz';

export default function DsaTopicsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [topics, setTopics] = useState([]);
  const [summary, setSummary] = useState(null);
  const [dsaCourse, setDsaCourse] = useState(null);
  const [showPlaylistPlayer, setShowPlaylistPlayer] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState('');
  const [selectedSubtopicId, setSelectedSubtopicId] = useState('overview');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [error, setError] = useState('');

  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [playlistUrlInput, setPlaylistUrlInput] = useState('');
  const [playlistScope, setPlaylistScope] = useState('personal');
  const [savingPlaylist, setSavingPlaylist] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listData, progData, courseRes] = await Promise.allSettled([
        dsaApi.list({
          difficultyLevel: difficultyFilter || undefined,
          search: search.trim() || undefined,
        }),
        dsaApi.progress(),
        coursesApi.list({ section: 'dsa' }),
      ]);

      if (listData.status === 'rejected') throw listData.reason;

      const list = listData.value.topics || [];
      setTopics(list);
      if (progData.status === 'fulfilled') setSummary(progData.value.summary);
      if (courseRes.status === 'fulfilled') {
        const firstCourse = (courseRes.value.courses || [])[0] || null;
        setDsaCourse(firstCourse);
      }

      if (list.length > 0 && (!selectedSlug || !list.some((t) => t.slug === selectedSlug))) {
        const first = list[0];
        setSelectedSlug(first.slug);
        setSelectedSubtopicId(first.subtopics?.[0]?._id || 'overview');
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load DSA curriculum.'));
    } finally {
      setLoading(false);
    }
  }, [difficultyFilter, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const selectedTopic = topics.find((t) => t.slug === selectedSlug) || topics[0] || null;
  const activeSubtopic =
    selectedTopic && selectedSubtopicId !== 'overview'
      ? selectedTopic.subtopics.find((s) => s._id === selectedSubtopicId) || null
      : null;

  const handleSelectTopic = (topic) => {
    setSelectedSlug(topic.slug);
    setSelectedSubtopicId(topic.content ? 'overview' : topic.subtopics?.[0]?._id || 'overview');
  };

  const handleToggle = async (slug, payload) => {
    const key = payload.subtopicId || slug;
    setTogglingId(key);
    try {
      const res = await dsaApi.toggle(slug, payload);
      const updated = res.topic;
      setTopics((prev) => prev.map((t) => (t.slug === slug ? updated : t)));
      const progRes = await dsaApi.progress();
      setSummary(progRes.summary);
      showToast('Progress updated');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update DSA progress'), 'error');
    } finally {
      setTogglingId('');
    }
  };

  const handleSaveToMyNotes = async () => {
    if (!selectedTopic) return;
    const title = activeSubtopic
      ? `${selectedTopic.title}: ${activeSubtopic.title}`
      : `${selectedTopic.title} – Overview Notes`;

    const parts = [];
    if (activeSubtopic) {
      if (activeSubtopic.timeComplexity || activeSubtopic.spaceComplexity) {
        parts.push(
          `**Complexity**: Time \`${activeSubtopic.timeComplexity || '—'}\` | Space \`${activeSubtopic.spaceComplexity || '—'}\``
        );
      }
      if (activeSubtopic.content) parts.push(activeSubtopic.content);
      if (activeSubtopic.codeExample) {
        parts.push(`### Reference Code\n\`\`\`\n${activeSubtopic.codeExample}\n\`\`\``);
      }
    } else {
      parts.push(selectedTopic.content || selectedTopic.description);
    }

    setSavingNote(true);
    try {
      await notesApi.create({
        title,
        subject: 'DSA',
        topic: selectedTopic.title,
        category: 'Revision',
        tags: [selectedTopic.slug],
        content: parts.join('\n\n') || selectedTopic.description,
      });
      showToast('Saved to your personal Notes!');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save note'), 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showToast('Copy failed', 'error');
    }
  };

  const handleSavePlaylist = async (e) => {
    e.preventDefault();
    const targetSlug = dsaCourse?.slug || 'striver-a2z-dsa';
    setSavingPlaylist(true);
    try {
      const res = await coursesApi.updateVideo(targetSlug, {
        videoUrl: playlistUrlInput.trim(),
        scope: playlistScope,
      });
      setDsaCourse(res.course);
      setPlaylistModalOpen(false);
      setShowPlaylistPlayer(true);
      showToast('DSA video playlist updated!');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update DSA playlist link'), 'error');
    } finally {
      setSavingPlaylist(false);
    }
  };

  const goRelativeLesson = (delta) => {
    if (!selectedTopic) return;
    const sequence = ['overview', ...(selectedTopic.subtopics || []).map((s) => s._id)];
    const curIdx = sequence.indexOf(selectedSubtopicId);
    const nextIdx = curIdx + delta;
    if (nextIdx >= 0 && nextIdx < sequence.length) {
      setSelectedSubtopicId(sequence[nextIdx]);
    }
  };

  const activePlaylistUrl =
    selectedTopic?.videoUrl || dsaCourse?.videoUrl || DEFAULT_STRIVER_DSA_URL;

  return (
    <div className="space-y-5">
      <Card
        title="DSA A2Z Study Sheet & Lecture Notes"
        subtitle="Read structured topic guides, watch the embedded Striver DSA playlist, and solve linked practice problems"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <ProgressBar
              label={`Sheet Completion (${summary?.completedSubtopics || 0}/${summary?.totalSubtopics || 0} lessons)`}
              value={summary?.percent || 0}
              size="lg"
            />
          </div>
          <div className="text-sm text-slate-600 md:text-right">
            <strong className="text-slate-900">{summary?.completedTopics || 0}</strong> of{' '}
            <strong className="text-slate-900">{summary?.totalTopics || 0}</strong> modules finished
          </div>
        </div>
      </Card>

      {/* Embedded Striver A2Z DSA Video Playlist Banner */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
              <PlayCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {selectedTopic?.videoUrl
                  ? `${selectedTopic.title} – Video Lecture`
                  : dsaCourse?.title || "Striver's A2Z DSA Course (YouTube Playlist)"}
              </p>
              <p className="text-xs text-slate-500 truncate">
                Watch embedded Striver / custom playlist directly on Learnix while studying notes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPlaylistUrlInput(dsaCourse?.videoUrl || activePlaylistUrl);
                setPlaylistScope(isAdmin ? 'global' : 'personal');
                setPlaylistModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
            >
              <Link2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Set Striver Playlist Link</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPlaylistPlayer((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700"
            >
              <span>{showPlaylistPlayer ? 'Hide Video Player' : 'Watch Playlist'}</span>
              {showPlaylistPlayer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {showPlaylistPlayer && (
          <div className="px-5 pb-5 pt-3 border-t border-slate-200 space-y-3">
            <YouTubeEmbed
              url={activePlaylistUrl}
              title={selectedTopic?.videoUrl ? selectedTopic.title : "Striver's A2Z DSA Course Playlist"}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search DSA modules..."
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
        <Loader label="Loading DSA lessons..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchData} />
      ) : topics.length === 0 ? (
        <EmptyState title="No DSA modules match your filter" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sheet Navigation */}
          <div className="lg:col-span-4 space-y-2.5">
            {topics.map((topic) => {
              const isTopicActive = selectedTopic?.slug === topic.slug;
              return (
                <div
                  key={topic._id}
                  className={`rounded-lg border overflow-hidden ${
                    isTopicActive ? 'border-blue-300 bg-white shadow-sm' : 'border-slate-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectTopic(topic)}
                    className={`w-full text-left p-3.5 transition-colors ${
                      isTopicActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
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

                  {isTopicActive && (
                    <div className="border-t border-slate-200 divide-y divide-slate-100">
                      <button
                        type="button"
                        onClick={() => setSelectedSubtopicId('overview')}
                        className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 ${
                          selectedSubtopicId === 'overview'
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>Topic Overview &amp; Cheat Sheet</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </button>

                      {topic.subtopics.map((sub, idx) => {
                        const activeLesson = selectedSubtopicId === sub._id;
                        return (
                          <div
                            key={sub._id}
                            className={`px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                              activeLesson ? 'bg-blue-50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedSubtopicId(sub._id)}
                              className={`text-left flex-1 text-xs leading-snug ${
                                activeLesson ? 'text-blue-700 font-semibold' : 'text-slate-700'
                              }`}
                            >
                              {topic.order}.{idx + 1} {sub.title}
                            </button>
                            <button
                              type="button"
                              disabled={togglingId === sub._id}
                              onClick={() =>
                                handleToggle(topic.slug, {
                                  subtopicId: sub._id,
                                  completed: !sub.completed,
                                })
                              }
                              aria-label={`Toggle ${sub.title}`}
                              className="shrink-0"
                            >
                              {sub.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-300 hover:text-slate-500" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Study Reader */}
          {selectedTopic && (
            <div className="lg:col-span-8">
              <Card
                title={
                  activeSubtopic
                    ? `${selectedTopic.title} — ${activeSubtopic.title}`
                    : `${selectedTopic.order}. ${selectedTopic.title} (Overview)`
                }
                subtitle={activeSubtopic ? activeSubtopic.description : selectedTopic.description}
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={savingNote}
                      onClick={handleSaveToMyNotes}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>{savingNote ? 'Saving...' : 'Save to My Notes'}</span>
                    </button>

                    {activeSubtopic ? (
                      <button
                        type="button"
                        disabled={togglingId === activeSubtopic._id}
                        onClick={() =>
                          handleToggle(selectedTopic.slug, {
                            subtopicId: activeSubtopic._id,
                            completed: !activeSubtopic.completed,
                          })
                        }
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                          activeSubtopic.completed
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                        } disabled:opacity-50`}
                      >
                        {activeSubtopic.completed ? 'Completed ✓' : 'Mark Lesson Complete'}
                      </button>
                    ) : (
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
                        {selectedTopic.progress.completed ? 'Topic Completed ✓' : 'Mark Topic Complete'}
                      </button>
                    )}
                  </div>
                }
              >
                <div className="space-y-6">
                  {activeSubtopic ? (
                    <>
                      {(activeSubtopic.timeComplexity || activeSubtopic.spaceComplexity) && (
                        <div className="flex flex-wrap gap-2">
                          {activeSubtopic.timeComplexity && (
                            <Badge variant="info">Time: {activeSubtopic.timeComplexity}</Badge>
                          )}
                          {activeSubtopic.spaceComplexity && (
                            <Badge variant="neutral">Space: {activeSubtopic.spaceComplexity}</Badge>
                          )}
                        </div>
                      )}

                      {activeSubtopic.content ? (
                        <MarkdownRenderer content={activeSubtopic.content} />
                      ) : (
                        <p className="text-sm text-slate-600">
                          {activeSubtopic.description ||
                            'Admin can add detailed lecture notes for this lesson from the Admin DSA panel.'}
                        </p>
                      )}

                      {activeSubtopic.codeExample && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden">
                          <div className="px-3.5 py-2 bg-slate-800 text-slate-200 flex items-center justify-between text-xs">
                            <span className="font-mono flex items-center gap-1.5">
                              <Code2 className="w-4 h-4 text-blue-400" />
                              <span>Reference Implementation</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(activeSubtopic.codeExample)}
                              className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
                            >
                              {copiedCode ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <pre className="p-4 bg-slate-900 text-slate-100 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed">
                            <code>{activeSubtopic.codeExample}</code>
                          </pre>
                        </div>
                      )}

                      {activeSubtopic.practiceProblems?.length > 0 && (
                        <div className="pt-2 border-t border-slate-200">
                          <h4 className="text-sm font-semibold text-slate-900 mb-3">
                            Practice Problems in Learnix Coding Workspace
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {activeSubtopic.practiceProblems.map((prob) => (
                              <Link
                                key={prob._id}
                                to={`/problems/${prob.slug}`}
                                className="p-3 rounded-md border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 flex items-center justify-between gap-2 text-sm"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-900 truncate">{prob.title}</p>
                                  <Badge variant={difficultyBadgeVariant(prob.difficulty)} className="mt-1">
                                    {prob.difficulty}
                                  </Badge>
                                </div>
                                <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {selectedTopic.content ? (
                        <MarkdownRenderer content={selectedTopic.content} />
                      ) : (
                        <p className="text-sm text-slate-600">{selectedTopic.description}</p>
                      )}

                      {selectedTopic.subtopics?.length > 0 && (
                        <div className="pt-2 border-t border-slate-200">
                          <h4 className="text-sm font-semibold text-slate-900 mb-3">
                            Lessons in this Module
                          </h4>
                          <div className="space-y-2">
                            {selectedTopic.subtopics.map((sub, idx) => (
                              <button
                                key={sub._id}
                                type="button"
                                onClick={() => setSelectedSubtopicId(sub._id)}
                                className="w-full text-left p-3 rounded-md border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 flex items-center justify-between gap-3"
                              >
                                <div>
                                  <p className="text-sm font-medium text-slate-900">
                                    {selectedTopic.order}.{idx + 1} {sub.title}
                                  </p>
                                  {sub.description && (
                                    <p className="text-xs text-slate-500 mt-0.5">{sub.description}</p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {sub.completed && <Badge variant="success">Done</Badge>}
                                  <ArrowRight className="w-4 h-4 text-blue-600" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {selectedTopic.resources?.length > 0 && (
                    <div className="pt-3 border-t border-slate-200">
                      <p className="text-xs font-medium text-slate-500 mb-2">Additional References (Optional)</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedTopic.resources.map((res, i) => (
                          <a
                            key={i}
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded hover:text-blue-600"
                          >
                            <span>{res.title}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs">
                    <button
                      type="button"
                      disabled={selectedSubtopicId === 'overview'}
                      onClick={() => goRelativeLesson(-1)}
                      className="px-3 py-1.5 border border-slate-300 rounded bg-white hover:bg-slate-50 disabled:opacity-40"
                    >
                      ← Previous Lesson
                    </button>
                    <button
                      type="button"
                      disabled={
                        !selectedTopic.subtopics?.length ||
                        selectedSubtopicId === selectedTopic.subtopics[selectedTopic.subtopics.length - 1]._id
                      }
                      onClick={() => goRelativeLesson(1)}
                      className="px-3 py-1.5 border border-slate-300 rounded bg-white hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next Lesson →
                    </button>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Custom Striver / DSA Playlist Modal */}
      <Modal
        isOpen={playlistModalOpen}
        onClose={() => setPlaylistModalOpen(false)}
        title="Embed Striver / DSA YouTube Playlist"
      >
        <form onSubmit={handleSavePlaylist} className="space-y-4">
          <FormField
            label="YouTube Playlist or Video URL"
            htmlFor="dsa-playlist-url"
            hint="Default starts Striver's A2Z DSA Course (L1 + full playlist). Paste any YouTube video+playlist URL or playlist link to switch."
          >
            <input
              id="dsa-playlist-url"
              type="url"
              value={playlistUrlInput}
              onChange={(e) => setPlaylistUrlInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=...&list=..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>

          {isAdmin && (
            <FormField label="Save Scope">
              <select
                value={playlistScope}
                onChange={(e) => setPlaylistScope(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                <option value="global">Update for all students (Global Default)</option>
                <option value="personal">Save for my account only</option>
              </select>
            </FormField>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlaylistModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPlaylist}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {savingPlaylist ? 'Saving...' : 'Save Playlist'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
