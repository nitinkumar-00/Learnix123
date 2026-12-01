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

const EMPTY_DSA = {
  title: '',
  order: 1,
  difficultyLevel: 'Beginner',
  description: '',
  subtopicsText: '',
  resourcesText: '',
};

export default function AdminDsaTopicsPage() {
  const { showToast } = useToast();
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_DSA);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTopics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listDsa();
      setTopics(res.topics || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load DSA topics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_DSA, order: topics.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      title: t.title,
      order: t.order || 1,
      difficultyLevel: t.difficultyLevel || 'Beginner',
      description: t.description || '',
      subtopicsText: (t.subtopics || []).map((s) => `${s.title} | ${s.description || ''}`).join('\n'),
      resourcesText: (t.resources || []).map((r) => `${r.title} | ${r.url} | ${r.type || 'article'}`).join('\n'),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      showToast('Title and description are required', 'error');
      return;
    }

    const subtopics = form.subtopicsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [title, description = ''] = line.split('|').map((s) => s.trim());
        return { title, description };
      });

    const resources = form.resourcesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [title, url = 'https://example.com', type = 'article'] = line.split('|').map((s) => s.trim());
        return { title, url, type };
      });

    const payload = {
      title: form.title.trim(),
      order: Number(form.order) || 1,
      difficultyLevel: form.difficultyLevel,
      description: form.description.trim(),
      subtopics,
      resources,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateDsa(editing._id, payload);
        showToast('DSA topic updated');
      } else {
        await adminApi.createDsa(payload);
        showToast('DSA topic created');
      }
      setModalOpen(false);
      await loadTopics();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save DSA topic'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteDsa(deleteTarget._id);
      showToast('DSA topic deleted');
      setDeleteTarget(null);
      await loadTopics();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete topic'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'order', header: 'Order', render: (t) => t.order },
    {
      key: 'title',
      header: 'Topic',
      render: (t) => (
        <div>
          <p className="font-medium text-slate-900">{t.title}</p>
          <p className="text-xs text-slate-500">{t.subtopics?.length || 0} subtopics • {t.resources?.length || 0} resources</p>
        </div>
      ),
    },
    {
      key: 'difficultyLevel',
      header: 'Level',
      render: (t) => <Badge variant={difficultyBadgeVariant(t.difficultyLevel)}>{t.difficultyLevel}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (t) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => openEdit(t)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded">
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setDeleteTarget(t)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-slate-900">Manage DSA Topics</h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Topic</span>
        </button>
      </div>

      {loading ? <Loader /> : error ? <ErrorMessage message={error} onRetry={loadTopics} /> : <Table columns={columns} data={topics} />}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit DSA Topic' : 'Create DSA Topic'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Title" required>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Order">
              <input
                type="number"
                value={form.order}
                onChange={(e) => setForm((p) => ({ ...p, order: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Difficulty">
              <select
                value={form.difficultyLevel}
                onChange={(e) => setForm((p) => ({ ...p, difficultyLevel: e.target.value }))}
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
          <FormField label="Subtopics (one per line: Title | Description)">
            <textarea
              rows={4}
              value={form.subtopicsText}
              onChange={(e) => setForm((p) => ({ ...p, subtopicsText: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
            />
          </FormField>
          <FormField label="Resources (one per line: Title | URL | article|video|practice|doc)">
            <textarea
              rows={3}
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
              {saving ? 'Saving...' : 'Save Topic'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete DSA Topic"
        message={`Delete "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
