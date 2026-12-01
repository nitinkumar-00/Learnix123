import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, ExternalLink } from 'lucide-react';
import { roadmapsApi } from '../api/roadmaps.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { difficultyBadgeVariant } from '../utils/formatters';

export default function RoadmapDetailPage() {
  const { slug } = useParams();
  const { showToast } = useToast();
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyStep, setBusyStep] = useState('');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await roadmapsApi.getBySlug(slug);
      setRoadmap(data.roadmap);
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

  return (
    <div className="space-y-6">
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
          label={`Progress (${roadmap.progress.completedStepsCount}/${roadmap.progress.totalSteps} steps)`}
          value={roadmap.progress.percent}
          size="lg"
        />
      </Card>

      <div className="space-y-3">
        {roadmap.steps.map((step) => (
          <div
            key={step.stepId}
            className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-4">
              <button
                type="button"
                disabled={busyStep === step.stepId}
                onClick={() => handleToggleStep(step)}
                className="flex items-start gap-3 text-left flex-1 disabled:opacity-60"
              >
                {step.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <h4
                    className={`text-base font-semibold ${
                      step.completed ? 'line-through text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    Step {step.order}: {step.title}
                  </h4>
                  <p className="text-sm text-slate-600 mt-1">{step.description}</p>
                </div>
              </button>
              <span className="text-xs text-slate-500 shrink-0">~{step.estimatedHours} hrs</span>
            </div>

            {step.topics?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pl-8">
                {step.topics.map((t) => (
                  <Badge key={t} variant="neutral">{t}</Badge>
                ))}
              </div>
            )}

            {step.resources?.length > 0 && (
              <div className="flex flex-wrap gap-2 pl-8 pt-1">
                {step.resources.map((res, idx) => (
                  <a
                    key={idx}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded border border-blue-200 hover:bg-blue-100"
                  >
                    <span>{res.title}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
