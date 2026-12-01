import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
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
import { difficultyBadgeVariant } from '../../utils/formatters';

const EMPTY_ROADMAP = {
  title: '',
  category: '',
  level: 'Beginner',
  estimatedWeeks: 6,
  targetRolesText: '',
  description: '',
  steps: [{ stepId: 'step-1', order: 1, title: '', description: '', estimatedHours: 4 }],
};

export default function AdminRoadmapsPage() {
  const { showToast } = useToast();
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_ROADMAP);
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
    setForm(EMPTY_ROADMAP);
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
      description: r.description,
      steps: r.steps?.length
        ? r.steps
        : [{ stepId: 'step-1', order: 1, title: '', description: '', estimatedHours: 4 }],
    });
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
      showToast('Title, category, and description are required', 'error');
      return;
    }

    const cleanedSteps = form.steps
      .filter((s) => s.title.trim())
      .map((s, idx) => ({
        stepId: s.stepId?.trim() || `step-${idx + 1}`,
        order: idx + 1,
        title: s.title.trim(),
        description: s.description.trim() || s.title.trim(),
        estimatedHours: Number(s.estimatedHours) || 4,
        topics: s.topics || [],
        resources: s.resources || [],
      }));

    const payload = {
      title: form.title.trim(),
      category: form.category.trim(),
      level: form.level,
      estimatedWeeks: Number(form.estimatedWeeks) || 6,
      targetRoles: form.targetRolesText.split(',').map((s) => s.trim()).filter(Boolean),
      description: form.description.trim(),
      steps: cleanedSteps,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateRoadmap(editing._id, payload);
        showToast('Roadmap updated');
      } else {
        await adminApi.createRoadmap(payload);
        showToast('Roadmap created');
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
      header: 'Title',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">{r.category} • {r.steps?.length || 0} steps</p>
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
          <button type="button" onClick={() => openEdit(r)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded">
            <Pencil className="w-4 h-4" />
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
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-slate-900">Manage Learning Roadmaps</h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Roadmap</span>
        </button>
      </div>

      {loading ? <Loader /> : error ? <ErrorMessage message={error} onRetry={loadRoadmaps} /> : <Table columns={columns} data={roadmaps} />}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Roadmap' : 'Create Roadmap'} size="xl">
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
                placeholder="Web Development"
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
          <FormField label="Description" required>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Ordered Steps</span>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    steps: [
                      ...p.steps,
                      {
                        stepId: `step-${p.steps.length + 1}`,
                        order: p.steps.length + 1,
                        title: '',
                        description: '',
                        estimatedHours: 4,
                      },
                    ],
                  }))
                }
                className="text-xs text-blue-600 hover:underline"
              >
                + Add Step
              </button>
            </div>
            {form.steps.map((s, idx) => (
              <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Step ID (e.g. step-1)"
                    value={s.stepId}
                    onChange={(e) => updateStep(idx, 'stepId', e.target.value)}
                    className="px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Step Title"
                    value={s.title}
                    onChange={(e) => updateStep(idx, 'title', e.target.value)}
                    className="px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Hours"
                    value={s.estimatedHours || 4}
                    onChange={(e) => updateStep(idx, 'estimatedHours', Number(e.target.value))}
                    className="px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Step description"
                    value={s.description}
                    onChange={(e) => updateStep(idx, 'description', e.target.value)}
                    className="flex-1 px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                  {form.steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({ ...p, steps: p.steps.filter((_, i) => i !== idx) }))
                      }
                      className="text-xs text-red-600 px-2"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-md">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Roadmap'}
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
