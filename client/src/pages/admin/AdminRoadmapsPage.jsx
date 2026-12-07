import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { getApiErrorMessage } from '../../api/axios';
import { useToast } from '../../hooks/useToast';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import ConfirmDialog from '../../components/ConfirmDialog';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import MarkdownRenderer from '../../components/MarkdownRenderer';
import { difficultyBadgeVariant } from '../../utils/formatters';

function createEmptyStep(order = 1) {
  return {
    stepId: `step-${order}`,
    order,
    title: '',
    description: '',
    content: '',
    keyTakeawaysText: '',
    topicsText: '',
    practiceSlugsText: '',
    estimatedHours: 4,
  };
}

const EMPTY_ROADMAP = {
  title: '',
  category: '',
  level: 'Beginner',
  estimatedWeeks: 6,
  targetRolesText: '',
  description: '',
  overviewNotes: '',
  steps: [createEmptyStep(1)],
};

export default function AdminRoadmapsPage() {
  const { showToast } = useToast();
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_ROADMAP);
  const [previewOverview, setPreviewOverview] = useState(false);
  const [expandedStepIdx, setExpandedStepIdx] = useState(0);
  const [previewStepIdx, setPreviewStepIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRoadmaps = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listRoadmaps();
      setRoadmaps(res.roadmaps || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load roadmaps.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoadmaps();
  }, [loadRoadmaps]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_ROADMAP, steps: [createEmptyStep(1)] });
    setPreviewOverview(false);
    setExpandedStepIdx(0);
    setPreviewStepIdx(null);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      title: r.title,
      category: r.category,
      level: r.level || 'Beginner',
      estimatedWeeks: r.estimatedWeeks || 6,
      targetRolesText: (r.targetRoles || []).join(', '),
      description: r.description || '',
      overviewNotes: r.overviewNotes || '',
      steps: r.steps?.length
        ? r.steps.map((s, idx) => ({
            stepId: s.stepId || `step-${idx + 1}`,
            order: s.order || idx + 1,
            title: s.title || '',
            description: s.description || '',
            content: s.content || '',
            keyTakeawaysText: (s.keyTakeaways || []).join('\n'),
            topicsText: (s.topics || []).join(', '),
            practiceSlugsText: (s.practiceProblemSlugs || []).join(', '),
            estimatedHours: s.estimatedHours || 4,
            resources: s.resources || [],
          }))
        : [createEmptyStep(1)],
    });
    setPreviewOverview(false);
    setExpandedStepIdx(0);
    setPreviewStepIdx(null);
    setModalOpen(true);
  };

  const updateStep = (idx, key, val) => {
    setForm((p) => {
      const steps = [...p.steps];
      steps[idx] = { ...steps[idx], [key]: val };
      return { ...p, steps };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.category.trim() || !form.description.trim()) {
      showToast('Title, category, and summary description are required', 'error');
      return;
    }

    const cleanedSteps = form.steps
      .filter((s) => s.title.trim())
      .map((s, idx) => ({
        stepId: s.stepId?.trim() || `step-${idx + 1}`,
        order: idx + 1,
        title: s.title.trim(),
        description: s.description.trim() || s.title.trim(),
        content: s.content || '',
        keyTakeaways: (s.keyTakeawaysText || '').split('\n').map((x) => x.trim()).filter(Boolean),
        topics: (s.topicsText || '').split(',').map((x) => x.trim()).filter(Boolean),
        practiceProblemSlugs: (s.practiceSlugsText || '').split(',').map((x) => x.trim()).filter(Boolean),
        estimatedHours: Number(s.estimatedHours) || 4,
        resources: s.resources || [],
      }));

    const payload = {
      title: form.title.trim(),
      category: form.category.trim(),
      level: form.level,
      estimatedWeeks: Number(form.estimatedWeeks) || 6,
      targetRoles: form.targetRolesText.split(',').map((s) => s.trim()).filter(Boolean),
      description: form.description.trim(),
      overviewNotes: form.overviewNotes,
      steps: cleanedSteps,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateRoadmap(editing._id, payload);
        showToast('Roadmap & notes updated');
      } else {
        await adminApi.createRoadmap(payload);
        showToast('Roadmap & notes created');
      }
      setModalOpen(false);
      await loadRoadmaps();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save roadmap'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteRoadmap(deleteTarget._id);
      showToast('Roadmap deleted');
      setDeleteTarget(null);
      await loadRoadmaps();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Delete failed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Roadmap & Modules',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">{r.category} • {r.steps?.length || 0} modules</p>
        </div>
      ),
    },
    {
      key: 'level',
      header: 'Level',
      render: (r) => <Badge variant={difficultyBadgeVariant(r.level)}>{r.level}</Badge>,
    },
    { key: 'weeks', header: 'Weeks', render: (r) => `${r.estimatedWeeks}w` },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-300 rounded hover:bg-slate-50"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Author Modules</span>
          </button>
          <button type="button" onClick={() => setDeleteTarget(r)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Author Learning Roadmaps & Step Notes</h2>
          <p className="text-xs text-slate-500">
            Write complete step-by-step study notes, key takeaways, and practice links directly inside each roadmap.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>New Roadmap</span>
        </button>
      </div>

      {loading ? <Loader /> : error ? <ErrorMessage message={error} onRetry={loadRoadmaps} /> : <Table columns={columns} data={roadmaps} />}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Roadmap: ${editing.title}` : 'Create Roadmap'} size="xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Title" required>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Category" required>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                placeholder="Web Development / DSA / Placement"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Level">
              <select
                value={form.level}
                onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </FormField>
            <FormField label="Estimated Weeks">
              <input
                type="number"
                value={form.estimatedWeeks}
                onChange={(e) => setForm((p) => ({ ...p, estimatedWeeks: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
          </div>
          <FormField label="Target Roles (comma-separated)">
            <input
              type="text"
              value={form.targetRolesText}
              onChange={(e) => setForm((p) => ({ ...p, targetRolesText: e.target.value }))}
              placeholder="Web Developer, Software Engineer/SDE"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>
          <FormField label="Short Description" required>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-slate-700">Track Overview & Study Guide (Markdown)</label>
              <button type="button" onClick={() => setPreviewOverview((p) => !p)} className="text-xs text-blue-600 hover:underline">
                {previewOverview ? 'Edit' : 'Preview'}
              </button>
            </div>
            {previewOverview ? (
              <div className="p-3 border border-slate-200 rounded bg-slate-50 max-h-48 overflow-y-auto">
                <MarkdownRenderer content={form.overviewNotes || '_Empty_'} />
              </div>
            ) : (
              <textarea
                rows={4}
                value={form.overviewNotes}
                onChange={(e) => setForm((p) => ({ ...p, overviewNotes: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
              />
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Modules & Study Notes ({form.steps.length})</span>
              <button
                type="button"
                onClick={() => {
                  const next = form.steps.length;
                  setForm((p) => ({ ...p, steps: [...p.steps, createEmptyStep(next + 1)] }));
                  setExpandedStepIdx(next);
                }}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                + Add Module Step
              </button>
            </div>

            {form.steps.map((s, idx) => {
              const isExpanded = expandedStepIdx === idx;
              const isPreview = previewStepIdx === idx;
              return (
                <div key={idx} className="border border-slate-200 rounded-md bg-slate-50 overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedStepIdx(isExpanded ? -1 : idx)}
                      className="flex items-center gap-2 text-left flex-1 text-sm font-medium text-slate-900"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      <span>Step {idx + 1}: {s.title || '(Untitled Step)'}</span>
                    </button>
                    {form.steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, steps: p.steps.filter((_, i) => i !== idx) }))}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="p-3.5 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <FormField label="Step ID">
                          <input
                            type="text"
                            value={s.stepId}
                            onChange={(e) => updateStep(idx, 'stepId', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                          />
                        </FormField>
                        <FormField label="Module Title" required>
                          <input
                            type="text"
                            value={s.title}
                            onChange={(e) => updateStep(idx, 'title', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-sm"
                          />
                        </FormField>
                        <FormField label="Est. Hours">
                          <input
                            type="number"
                            value={s.estimatedHours || 4}
                            onChange={(e) => updateStep(idx, 'estimatedHours', Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-sm"
                          />
                        </FormField>
                      </div>

                      <FormField label="Short Summary">
                        <input
                          type="text"
                          value={s.description}
                          onChange={(e) => updateStep(idx, 'description', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-sm"
                        />
                      </FormField>

                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-medium text-slate-700">Step Study Notes (Markdown)</label>
                          <button
                            type="button"
                            onClick={() => setPreviewStepIdx(isPreview ? null : idx)}
                            className="text-xs text-blue-600 hover:underline"
                          >
                            {isPreview ? 'Edit' : 'Preview'}
                          </button>
                        </div>
                        {isPreview ? (
                          <div className="p-3 bg-white border border-slate-200 rounded max-h-48 overflow-y-auto">
                            <MarkdownRenderer content={s.content || '_Empty_'} />
                          </div>
                        ) : (
                          <textarea
                            rows={5}
                            value={s.content}
                            onChange={(e) => updateStep(idx, 'content', e.target.value)}
                            placeholder="Write complete module lecture notes, code examples, and concepts..."
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                          />
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <FormField label="Key Takeaways (one per line)">
                          <textarea
                            rows={3}
                            value={s.keyTakeawaysText}
                            onChange={(e) => updateStep(idx, 'keyTakeawaysText', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                          />
                        </FormField>
                        <div className="space-y-2.5">
                          <FormField label="Topic Tags (comma-separated)">
                            <input
                              type="text"
                              value={s.topicsText}
                              onChange={(e) => updateStep(idx, 'topicsText', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                            />
                          </FormField>
                          <FormField label="Practice Problem Slugs (comma-separated)">
                            <input
                              type="text"
                              value={s.practiceSlugsText}
                              onChange={(e) => updateStep(idx, 'practiceSlugsText', e.target.value)}
                              placeholder="two-sum-indices"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                            />
                          </FormField>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-md">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Publish Roadmap & Notes'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Roadmap"
        message={`Delete "${deleteTarget?.title}" and student progress on it?`}
      />
    </div>
  );
}
