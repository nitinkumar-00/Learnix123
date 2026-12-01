import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import { roadmapsApi } from '../api/roadmaps.api';
import { profileApi } from '../api/profile.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import FormField from '../components/FormField';
import { difficultyBadgeVariant } from '../utils/formatters';

const ROLES = ['Web Developer', 'Software Engineer/SDE', 'Data/Backend'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export default function RoadmapsListPage() {
  const { showToast } = useToast();
  const [roadmaps, setRoadmaps] = useState([]);
  const [recs, setRecs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [targetRole, setTargetRole] = useState('Software Engineer/SDE');
  const [currentLevel, setCurrentLevel] = useState('Beginner');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [editingPrefs, setEditingPrefs] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rmData, recData] = await Promise.all([
        roadmapsApi.list(),
        roadmapsApi.recommendations(),
      ]);
      setRoadmaps(rmData.roadmaps || []);
      setRecs(recData);
      if (recData?.preferences?.targetRole) setTargetRole(recData.preferences.targetRole);
      if (recData?.preferences?.currentLevel) setCurrentLevel(recData.preferences.currentLevel);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load learning roadmaps.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await profileApi.update({ targetRole, currentLevel });
      showToast('Learning preferences saved');
      setEditingPrefs(false);
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save preferences'), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) return <Loader label="Loading learning roadmaps..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  const showOnboardingForm = recs?.needsOnboarding || editingPrefs;
  const suggestedSlugs = new Set((recs?.suggestedRoadmaps || []).map((r) => r.slug));

  return (
    <div className="space-y-6">
      {showOnboardingForm ? (
        <Card
          title="Personalize Your Learning Roadmap"
          subtitle="Tell us your target career role and current level so we can rank recommendations for you."
        >
          <form onSubmit={handleSavePreferences} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <FormField label="Target Career Role" htmlFor="rm-role" required>
              <select
                id="rm-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Current Level" htmlFor="rm-level" required>
              <select
                id="rm-level"
                value={currentLevel}
                onChange={(e) => setCurrentLevel(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </FormField>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingPrefs}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {savingPrefs ? 'Saving...' : 'Save Preferences'}
              </button>
              {editingPrefs && !recs?.needsOnboarding && (
                <button
                  type="button"
                  onClick={() => setEditingPrefs(false)}
                  className="px-4 py-2 border border-slate-300 bg-white text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </Card>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Personalized for <strong>{recs?.preferences?.targetRole}</strong> ({recs?.preferences?.currentLevel})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEditingPrefs(true)}
            className="text-xs font-medium text-blue-600 hover:underline self-start sm:self-auto"
          >
            Update Goal
          </button>
        </div>
      )}

      {recs?.nextStep && (
        <Card title="Recommended Next Step" subtitle={recs.nextStep.roadmap.title}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-semibold text-slate-900">{recs.nextStep.step.title}</h4>
              <p className="text-sm text-slate-600 mt-0.5">{recs.nextStep.step.description}</p>
            </div>
            <Link
              to={`/roadmaps/${recs.nextStep.roadmap.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 shrink-0"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Card>
      )}

      {roadmaps.length === 0 ? (
        <EmptyState title="No learning roadmaps available" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {roadmaps.map((rm) => {
            const isSuggested = suggestedSlugs.has(rm.slug);
            return (
              <Card
                key={rm._id}
                title={rm.title}
                subtitle={`${rm.category} • ${rm.steps.length} steps`}
                action={
                  <div className="flex items-center gap-1.5">
                    {isSuggested && !rm.progress.started && <Badge variant="info">Recommended</Badge>}
                    <Badge variant={difficultyBadgeVariant(rm.level)}>{rm.level}</Badge>
                  </div>
                }
              >
                <div className="space-y-4">
                  <p className="text-sm text-slate-600">{rm.description}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      ~{rm.estimatedWeeks} weeks
                    </span>
                    <span>
                      {rm.progress.completedStepsCount} / {rm.progress.totalSteps} completed
                    </span>
                  </div>
                  <ProgressBar value={rm.progress.percent} />
                  <div className="pt-1">
                    <Link
                      to={`/roadmaps/${rm.slug}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                    >
                      <span>{rm.progress.started ? 'Open Roadmap' : 'Start Roadmap'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
