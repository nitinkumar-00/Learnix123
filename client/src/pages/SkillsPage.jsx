import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Sparkles, BookOpen, BookmarkPlus } from 'lucide-react';
import { skillsApi } from '../api/skills.api';
import { notesApi } from '../api/notes.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { difficultyBadgeVariant, statusBadgeVariant } from '../utils/formatters';

export default function SkillsPage() {
  const { showToast } = useToast();
  const [grouped, setGrouped] = useState({});
  const [categories, setCategories] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [activeSkillNotes, setActiveSkillNotes] = useState(null);
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState('');

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [skillRes, recRes] = await Promise.all([
        skillsApi.list({
          category: selectedCategory || undefined,
          search: search.trim() || undefined,
        }),
        skillsApi.recommendations(),
      ]);
      setGrouped(skillRes.grouped || {});
      setCategories(skillRes.categories || []);
      setRecommendations(recRes.recommendations || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load skills.'));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleUpdate = async (skillId, payload) => {
    setUpdatingId(skillId);
    try {
      const res = await skillsApi.updateProgress(skillId, payload);
      const updated = res.skill;
      setGrouped((prev) => {
        const next = { ...prev };
        for (const cat of Object.keys(next)) {
          next[cat] = next[cat].map((s) => (s._id === skillId ? updated : s));
        }
        return next;
      });
      const recRes = await skillsApi.recommendations();
      setRecommendations(recRes.recommendations || []);
      showToast('Skill progress saved');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update skill progress'), 'error');
    } finally {
      setUpdatingId('');
    }
  };

  const handleSaveSkillToNotes = async (skill) => {
    setSavingNote(true);
    try {
      await notesApi.create({
        title: `${skill.name} – Study Notes`,
        subject: skill.category,
        topic: skill.name,
        category: 'Revision',
        tags: [skill.slug],
        content: skill.content || skill.description,
      });
      showToast('Skill notes saved to your Notes!');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save to notes'), 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const categoryEntries = Object.entries(grouped);

  return (
    <div className="space-y-6">
      {recommendations.length > 0 && (
        <Card
          title="Recommended Skills for You"
          subtitle="Based on your profile skills, target role, and active roadmaps"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recommendations.slice(0, 3).map((rec) => (
              <div key={rec._id} className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                    {rec.name}
                  </span>
                  <Badge variant="info">{rec.category}</Badge>
                </div>
                <p className="text-xs text-slate-600">{rec.reason}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search skills..."
          className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Loader label="Loading skills..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadSkills} />
      ) : categoryEntries.length === 0 ? (
        <EmptyState title="No skills found" />
      ) : (
        <div className="space-y-6">
          {categoryEntries.map(([category, items]) => (
            <div key={category} className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900">{category}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((skill) => (
                  <Card
                    key={skill._id}
                    title={skill.name}
                    action={
                      <div className="flex items-center gap-1.5">
                        <Badge variant={difficultyBadgeVariant(skill.level)}>{skill.level}</Badge>
                        <Badge variant={statusBadgeVariant(skill.progress.status)}>
                          {skill.progress.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    }
                  >
                    <div className="space-y-3">
                      <p className="text-sm text-slate-600">{skill.description}</p>

                      {skill.relatedRoadmap && (
                        <p className="text-xs text-slate-500">
                          Related Roadmap:{' '}
                          <Link to={`/roadmaps/${skill.relatedRoadmap.slug}`} className="text-blue-600 hover:underline">
                            {skill.relatedRoadmap.title}
                          </Link>
                        </p>
                      )}

                      <ProgressBar value={skill.progress.percent} />

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <select
                          aria-label={`Status for ${skill.name}`}
                          disabled={updatingId === skill._id}
                          value={skill.progress.status}
                          onChange={(e) => handleUpdate(skill._id, { status: e.target.value })}
                          className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="not_started">Not Started</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>

                        <select
                          aria-label={`Completion percent for ${skill.name}`}
                          disabled={updatingId === skill._id}
                          value={skill.progress.percent}
                          onChange={(e) => handleUpdate(skill._id, { percent: Number(e.target.value) })}
                          className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {[0, 25, 50, 75, 100].map((pct) => (
                            <option key={pct} value={pct}>{pct}%</option>
                          ))}
                        </select>
                      </div>

                      {skill.recommendedActivities?.length > 0 && (
                        <ul className="text-xs text-slate-600 list-disc pl-4 space-y-0.5">
                          {skill.recommendedActivities.map((act, idx) => (
                            <li key={idx}>{act}</li>
                          ))}
                        </ul>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setActiveSkillNotes(skill)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Read Study Notes</span>
                        </button>

                        {skill.resources?.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {skill.resources.map((res, idx) => (
                              <a
                                key={idx}
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600"
                              >
                                <span>{res.title}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeSkillNotes)}
        onClose={() => setActiveSkillNotes(null)}
        title={activeSkillNotes ? `${activeSkillNotes.name} — Study Notes` : ''}
        size="lg"
      >
        {activeSkillNotes && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div className="flex gap-2">
                <Badge variant="info">{activeSkillNotes.category}</Badge>
                <Badge variant={difficultyBadgeVariant(activeSkillNotes.level)}>
                  {activeSkillNotes.level}
                </Badge>
              </div>
              <button
                type="button"
                disabled={savingNote}
                onClick={() => handleSaveSkillToNotes(activeSkillNotes)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>{savingNote ? 'Saving...' : 'Save to My Notes'}</span>
              </button>
            </div>

            <MarkdownRenderer
              content={activeSkillNotes.content || activeSkillNotes.description}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
