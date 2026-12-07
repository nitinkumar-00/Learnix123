import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, BookmarkPlus, BookOpen, ArrowRight } from 'lucide-react';
import { roadmapsApi } from '../api/roadmaps.api';
import { notesApi } from '../api/notes.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { difficultyBadgeVariant } from '../utils/formatters';

export default function RoadmapDetailPage() {
  const { slug } = useParams();
  const { showToast } = useToast();
  const [roadmap, setRoadmap] = useState(null);
  const [selectedStepId, setSelectedStepId] = useState('overview'); // 'overview' | step.stepId
  const [loading, setLoading] = useState(true);
  const [busyStep, setBusyStep] = useState('');
  const [starting, setStarting] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState('');

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await roadmapsApi.getBySlug(slug);
      const rm = data.roadmap;
      setRoadmap(rm);
      if (rm.steps?.length) {
        const firstIncomplete = rm.steps.find((s) => !s.completed);
        setSelectedStepId(firstIncomplete?.stepId || rm.steps[0].stepId);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load roadmap.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadRoadmap();
  }, [loadRoadmap]);

  const handleStart = async () => {
    setStarting(true);
    try {
      const data = await roadmapsApi.start(slug);
      setRoadmap(data.roadmap);
      showToast('Roadmap started');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not start roadmap'), 'error');
    } finally {
      setStarting(false);
    }
  };

  const handleToggleStep = async (step) => {
    setBusyStep(step.stepId);
    try {
      const data = await roadmapsApi.toggleStep(slug, step.stepId, {
        completed: !step.completed,
      });
      setRoadmap(data.roadmap);
      showToast(step.completed ? 'Step marked incomplete' : 'Step marked complete');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update step'), 'error');
    } finally {
      setBusyStep('');
    }
  };

  if (loading) return <Loader label="Loading roadmap..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadRoadmap} />;
  if (!roadmap) return null;

  const activeStep =
    selectedStepId !== 'overview'
      ? roadmap.steps.find((s) => s.stepId === selectedStepId) || null
      : null;

  const handleSaveToNotes = async () => {
    const title = activeStep
      ? `${roadmap.title}: ${activeStep.title}`
      : `${roadmap.title} – Track Overview`;
    const body = activeStep
      ? [
          activeStep.content || activeStep.description,
          activeStep.keyTakeaways?.length
            ? `### Key Takeaways\n${activeStep.keyTakeaways.map((k) => `- ${k}`).join('\n')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n')
      : roadmap.overviewNotes || roadmap.description;

    setSavingNote(true);
    try {
      await notesApi.create({
        title,
        subject: roadmap.category,
        topic: activeStep ? activeStep.title : roadmap.title,
        category: 'Lecture',
        tags: activeStep?.topics || [roadmap.slug],
        content: body,
      });
      showToast('Saved to your personal Notes!');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save note'), 'error');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Link to="/roadmaps" className="inline-flex items-center gap-1 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Roadmaps</span>
        </Link>
      </div>

      <Card
        title={roadmap.title}
        subtitle={`${roadmap.category} • ~${roadmap.estimatedWeeks} weeks`}
        action={
          <div className="flex items-center gap-2">
            <Badge variant={difficultyBadgeVariant(roadmap.level)}>{roadmap.level}</Badge>
            {!roadmap.progress.started && (
              <button
                type="button"
                onClick={handleStart}
                disabled={starting}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-medium rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {starting ? 'Starting...' : 'Start Roadmap'}
              </button>
            )}
          </div>
        }
      >
        <p className="text-sm text-slate-700 mb-4">{roadmap.description}</p>
        <ProgressBar
          label={`Progress (${roadmap.progress.completedStepsCount}/${roadmap.progress.totalSteps} modules)`}
          value={roadmap.progress.percent}
          size="lg"
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Module Step Navigation */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setSelectedStepId('overview')}
            className={`w-full text-left px-4 py-3 text-sm flex items-center gap-2 ${
              selectedStepId === 'overview'
                ? 'bg-blue-50 text-blue-700 font-semibold'
                : 'text-slate-800 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Track Overview & Study Plan</span>
          </button>

          {roadmap.steps.map((step) => {
            const active = selectedStepId === step.stepId;
            return (
              <div
                key={step.stepId}
                className={`px-4 py-3 flex items-start justify-between gap-2 ${
                  active ? 'bg-blue-50' : 'hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedStepId(step.stepId)}
                  className="text-left flex-1 min-w-0"
                >
                  <p className={`text-sm font-medium ${active ? 'text-blue-700' : 'text-slate-900'}`}>
                    {step.order}. {step.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">~{step.estimatedHours} hrs</p>
                </button>

                <button
                  type="button"
                  disabled={busyStep === step.stepId}
                  onClick={() => handleToggleStep(step)}
                  aria-label={`Toggle step ${step.title}`}
                  className="shrink-0 mt-0.5"
                >
                  {step.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 hover:text-slate-500" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Right Module Study Content */}
        <div className="lg:col-span-8">
          <Card
            title={activeStep ? `Module ${activeStep.order}: ${activeStep.title}` : 'Roadmap Overview Notes'}
            subtitle={activeStep ? activeStep.description : roadmap.description}
            action={
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={savingNote}
                  onClick={handleSaveToNotes}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>{savingNote ? 'Saving...' : 'Save to My Notes'}</span>
                </button>

                {activeStep && (
                  <button
                    type="button"
                    disabled={busyStep === activeStep.stepId}
                    onClick={() => handleToggleStep(activeStep)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                      activeStep.completed
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                    } disabled:opacity-50`}
                  >
                    {activeStep.completed ? 'Completed ✓' : 'Mark Module Complete'}
                  </button>
                )}
              </div>
            }
          >
            {activeStep ? (
              <div className="space-y-5">
                {activeStep.topics?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeStep.topics.map((t) => (
                      <Badge key={t} variant="neutral">{t}</Badge>
                    ))}
                  </div>
                )}

                {activeStep.content ? (
                  <MarkdownRenderer content={activeStep.content} />
                ) : (
                  <p className="text-sm text-slate-600">{activeStep.description}</p>
                )}

                {activeStep.keyTakeaways?.length > 0 && (
                  <div className="p-4 rounded-md bg-blue-50/50 border border-blue-200">
                    <h4 className="text-sm font-semibold text-slate-900 mb-2">Key Takeaways</h4>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                      {activeStep.keyTakeaways.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeStep.practiceProblemSlugs?.length > 0 && (
                  <div className="pt-2 border-t border-slate-200">
                    <h4 className="text-sm font-semibold text-slate-900 mb-2">Recommended Practice Problems</h4>
                    <div className="flex flex-wrap gap-2">
                      {activeStep.practiceProblemSlugs.map((ps) => (
                        <Link
                          key={ps}
                          to={`/problems/${ps}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
                        >
                          <span>{ps}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {activeStep.resources?.length > 0 && (
                  <div className="pt-3 border-t border-slate-200">
                    <p className="text-xs font-medium text-slate-500 mb-2">Extra References (Optional)</p>
                    <div className="flex flex-wrap gap-2">
                      {activeStep.resources.map((res, idx) => (
                        <a
                          key={idx}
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
              </div>
            ) : (
              <MarkdownRenderer content={roadmap.overviewNotes || roadmap.description} />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
