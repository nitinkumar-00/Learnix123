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

const SKILL_CATEGORIES = [
  'Programming',
  'Web Development',
  'Databases',
  'CS Fundamentals',
  'Tools and DevOps',
  'Soft Skills',
  'Aptitude',
  'Placement Preparation',
];

const EMPTY_SKILL = {
  name: '',
  category: 'Programming',
  level: 'Beginner',
  description: '',
  activitiesText: '',
  resourcesText: '',
};

export default function AdminSkillsPage() {
  const { showToast } = useToast();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SKILL);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listSkills();
      setSkills(res.skills || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load skills.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_SKILL);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      name: s.name,
      category: s.category,
      level: s.level || 'Beginner',
      description: s.description || '',
      activitiesText: (s.recommendedActivities || []).join('\n'),
      resourcesText: (s.resources || []).map((r) => `${r.title} | ${r.url} | ${r.type || 'article'}`).join('\n'),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.description.trim()) {
      showToast('Name and description are required', 'error');
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      level: form.level,
      description: form.description.trim(),
      recommendedActivities: form.activitiesText.split('\n').map((l) => l.trim()).filter(Boolean),
      resources: form.resourcesText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const [title, url = 'https://example.com', type = 'article'] = line.split('|').map((x) => x.trim());
          return { title, url, type };
        }),
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateSkill(editing._id, payload);
        showToast('Skill updated');
      } else {
        await adminApi.createSkill(payload);
        showToast('Skill created');
      }
      setModalOpen(false);
      await loadSkills();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save skill'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteSkill(deleteTarget._id);
      showToast('Skill deleted');
      setDeleteTarget(null);
      await loadSkills();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Delete failed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'name', header: 'Skill', render: (s) => <span className="font-medium text-slate-900">{s.name}</span> },
    { key: 'category', header: 'Category', render: (s) => <Badge variant="info">{s.category}</Badge> },
    { key: 'level', header: 'Level', render: (s) => <Badge variant={difficultyBadgeVariant(s.level)}>{s.level}</Badge> },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => openEdit(s)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded">
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setDeleteTarget(s)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-slate-900">Manage Skills</h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Skill</span>
        </button>
      </div>

      {loading ? <Loader /> : error ? <ErrorMessage message={error} onRetry={loadSkills} /> : <Table columns={columns} data={skills} />}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Skill' : 'Create Skill'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Skill Name" required>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Category" required>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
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
          </div>
          <FormField label="Description" required>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>
          <FormField label="Recommended Activities (one per line)">
            <textarea
              rows={3}
              value={form.activitiesText}
              onChange={(e) => setForm((p) => ({ ...p, activitiesText: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
            />
          </FormField>
          <FormField label="Resources (one per line: Title | URL | type)">
            <textarea
              rows={2}
              value={form.resourcesText}
              onChange={(e) => setForm((p) => ({ ...p, resourcesText: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
            />
          </FormField>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-md">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Skill'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Skill"
        message={`Delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
