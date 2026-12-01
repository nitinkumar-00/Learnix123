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
import Pagination from '../../components/Pagination';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import { difficultyBadgeVariant } from '../../utils/formatters';

const EMPTY_PROBLEM = {
  title: '',
  slug: '',
  difficulty: 'Easy',
  topicTagsText: '',
  description: '',
  constraints: '',
  scheduledDate: '',
  isPublished: true,
  sampleTestCases: [{ input: '', expectedOutput: '' }],
  hiddenTestCases: [{ input: '', expectedOutput: '' }],
  starterCode: { cpp: '', java: '', python: '', javascript: '' },
};

export default function AdminProblemsPage() {
  const { showToast } = useToast();
  const [problems, setProblems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', difficulty: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PROBLEM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProblems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listProblems({
        page: filters.page,
        limit: 15,
        search: filters.search.trim() || undefined,
        difficulty: filters.difficulty || undefined,
      });
      setProblems(res.problems || []);
      setPagination(res.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load problems.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadProblems();
  }, [loadProblems]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_PROBLEM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title || '',
      slug: p.slug || '',
      difficulty: p.difficulty || 'Easy',
      topicTagsText: (p.topicTags || []).join(', '),
      description: p.description || '',
      constraints: p.constraints || '',
      scheduledDate: p.scheduledDate || '',
      isPublished: p.isPublished !== false,
      sampleTestCases: p.sampleTestCases?.length ? p.sampleTestCases : [{ input: '', expectedOutput: '' }],
      hiddenTestCases: p.hiddenTestCases?.length ? p.hiddenTestCases : [{ input: '', expectedOutput: '' }],
      starterCode: {
        cpp: p.starterCode?.cpp || '',
        java: p.starterCode?.java || '',
        python: p.starterCode?.python || '',
        javascript: p.starterCode?.javascript || '',
      },
    });
    setModalOpen(true);
  };

  const updateCase = (field, idx, key, val) => {
    setForm((prev) => {
      const arr = [...prev[field]];
      arr[idx] = { ...arr[idx], [key]: val };
      return { ...prev, [field]: arr };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validSamples = form.sampleTestCases.filter((tc) => tc.expectedOutput.trim() !== '');
    if (!form.title.trim() || !form.description.trim() || validSamples.length === 0) {
      showToast('Title, description, and at least 1 sample test case with expected output are required', 'error');
      return;
    }

    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      difficulty: form.difficulty,
      topicTags: form.topicTagsText.split(',').map((s) => s.trim()).filter(Boolean),
      description: form.description,
      constraints: form.constraints,
      scheduledDate: form.scheduledDate.trim() || undefined,
      isPublished: form.isPublished,
      sampleTestCases: validSamples,
      hiddenTestCases: form.hiddenTestCases.filter((tc) => tc.expectedOutput.trim() !== ''),
      starterCode: form.starterCode,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateProblem(editing._id, payload);
        showToast('Problem updated');
      } else {
        await adminApi.createProblem(payload);
        showToast('Problem created');
      }
      setModalOpen(false);
      await loadProblems();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save problem'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteProblem(deleteTarget._id);
      showToast('Problem deleted');
      setDeleteTarget(null);
      await loadProblems();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete problem'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (p) => (
        <div>
          <p className="font-medium text-slate-900">{p.title}</p>
          <p className="text-xs text-slate-500 font-mono">{p.slug}</p>
        </div>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      render: (p) => <Badge variant={difficultyBadgeVariant(p.difficulty)}>{p.difficulty}</Badge>,
    },
    {
      key: 'tests',
      header: 'Test Cases',
      render: (p) => (
        <span className="text-xs text-slate-600">
          {p.sampleTestCases?.length || 0} sample / {p.hiddenTestCases?.length || 0} hidden
        </span>
      ),
    },
    {
      key: 'scheduledDate',
      header: 'Daily Date',
      render: (p) => <span className="text-xs font-mono">{p.scheduledDate || '—'}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(p)}
            aria-label={`Edit ${p.title}`}
            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(p)}
            aria-label={`Delete ${p.title}`}
            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 gap-3">
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
            placeholder="Search problems..."
            className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
          />
          <select
            value={filters.difficulty}
            onChange={(e) => setFilters((p) => ({ ...p, difficulty: e.target.value, page: 1 }))}
            className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
          >
            <option value="">All</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Problem</span>
        </button>
      </div>

      {loading ? (
        <Loader label="Loading problems..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadProblems} />
      ) : (
        <>
          <Table columns={columns} data={problems} />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
          />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Coding Problem' : 'Create Coding Problem'}
        size="xl"
      >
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
            <FormField label="Difficulty" required>
              <select
                value={form.difficulty}
                onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </FormField>
            <FormField label="Daily Scheduled Date">
              <input
                type="date"
                value={form.scheduledDate}
                onChange={(e) => setForm((p) => ({ ...p, scheduledDate: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Topic Tags (comma-separated)">
              <input
                type="text"
                value={form.topicTagsText}
                onChange={(e) => setForm((p) => ({ ...p, topicTagsText: e.target.value }))}
                placeholder="Arrays, Two Pointers"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Constraints">
              <input
                type="text"
                value={form.constraints}
                onChange={(e) => setForm((p) => ({ ...p, constraints: e.target.value }))}
                placeholder="1 <= n <= 10^5"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
          </div>

          <FormField label="Description (Markdown)" required>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {['python', 'javascript', 'cpp', 'java'].map((lang) => (
              <FormField key={lang} label={`Starter Code (${lang})`}>
                <textarea
                  rows={2}
                  value={form.starterCode[lang] || ''}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      starterCode: { ...p.starterCode, [lang]: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs font-mono"
                />
              </FormField>
            ))}
          </div>

          {/* Sample Test Cases */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Sample Test Cases *</span>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    sampleTestCases: [...p.sampleTestCases, { input: '', expectedOutput: '' }],
                  }))
                }
                className="text-xs text-blue-600 hover:underline"
              >
                + Add Sample Case
              </button>
            </div>
            {form.sampleTestCases.map((tc, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded">
                <textarea
                  rows={2}
                  placeholder="Stdin input"
                  value={tc.input}
                  onChange={(e) => updateCase('sampleTestCases', i, 'input', e.target.value)}
                  className="px-2 py-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                />
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    placeholder="Expected stdout"
                    value={tc.expectedOutput}
                    onChange={(e) => updateCase('sampleTestCases', i, 'expectedOutput', e.target.value)}
                    className="flex-1 px-2 py-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                  />
                  {form.sampleTestCases.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          sampleTestCases: p.sampleTestCases.filter((_, idx) => idx !== i),
                        }))
                      }
                      className="text-red-600 text-xs px-2"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Hidden Test Cases */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Hidden Test Cases</span>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    hiddenTestCases: [...p.hiddenTestCases, { input: '', expectedOutput: '' }],
                  }))
                }
                className="text-xs text-blue-600 hover:underline"
              >
                + Add Hidden Case
              </button>
            </div>
            {form.hiddenTestCases.map((tc, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded">
                <textarea
                  rows={2}
                  placeholder="Hidden stdin input"
                  value={tc.input}
                  onChange={(e) => updateCase('hiddenTestCases', i, 'input', e.target.value)}
                  className="px-2 py-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                />
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    placeholder="Expected stdout"
                    value={tc.expectedOutput}
                    onChange={(e) => updateCase('hiddenTestCases', i, 'expectedOutput', e.target.value)}
                    className="flex-1 px-2 py-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        hiddenTestCases: p.hiddenTestCases.filter((_, idx) => idx !== i),
                      }))
                    }
                    className="text-red-600 text-xs px-2"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm border border-slate-300 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editing ? 'Update Problem' : 'Create Problem'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Problem"
        message={`Delete "${deleteTarget?.title}" and all associated student submissions?`}
        confirmLabel="Delete Problem"
      />
    </div>
  );
}
