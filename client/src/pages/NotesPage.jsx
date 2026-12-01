import { useCallback, useEffect, useState } from 'react';
import { Plus, Pin, Pencil, Trash2, Search } from 'lucide-react';
import { notesApi } from '../api/notes.api';
import { getApiErrorMessage, getApiFieldErrors } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { formatDateTime } from '../utils/formatters';

const CATEGORIES = ['Lecture', 'Revision', 'Interview', 'Project', 'Other'];

const EMPTY_FORM = {
  title: '',
  subject: '',
  topic: '',
  category: 'Lecture',
  tagsText: '',
  content: '',
  isPinned: false,
};

export default function NotesPage() {
  const { showToast } = useToast();
  const [notes, setNotes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ q: '', subject: '', category: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [notesRes, subjRes] = await Promise.all([
        notesApi.list({
          page: filters.page,
          limit: 9,
          q: filters.q.trim() || undefined,
          subject: filters.subject || undefined,
          category: filters.category || undefined,
        }),
        notesApi.subjects(),
      ]);
      setNotes(notesRes.notes || []);
      setPagination(notesRes.pagination || { page: 1, totalPages: 1 });
      setSubjects(subjRes.subjects || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load notes.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const openCreate = () => {
    setEditingNote(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (note) => {
    setEditingNote(note);
    setForm({
      title: note.title,
      subject: note.subject,
      topic: note.topic || '',
      category: note.category || 'Lecture',
      tagsText: (note.tags || []).join(', '),
      content: note.content,
      isPinned: Boolean(note.isPinned),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.subject.trim()) errs.subject = 'Subject is required';
    if (!form.content.trim()) errs.content = 'Content is required';
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const payload = {
      title: form.title.trim(),
      subject: form.subject.trim(),
      topic: form.topic.trim(),
      category: form.category,
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      content: form.content,
      isPinned: form.isPinned,
    };

    setSaving(true);
    setFormErrors({});
    try {
      if (editingNote) {
        await notesApi.update(editingNote._id, payload);
        showToast('Note updated');
      } else {
        await notesApi.create(payload);
        showToast('Note created');
      }
      setModalOpen(false);
      await loadNotes();
    } catch (err) {
      setFormErrors(getApiFieldErrors(err));
      showToast(getApiErrorMessage(err, 'Failed to save note'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note) => {
    try {
      await notesApi.update(note._id, { isPinned: !note.isPinned });
      showToast(note.isPinned ? 'Note unpinned' : 'Note pinned');
      await loadNotes();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update pin status'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await notesApi.remove(deleteTarget._id);
      showToast('Note deleted');
      setDeleteTarget(null);
      await loadNotes();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete note'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value, page: 1 }))}
              placeholder="Search notes..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={filters.subject}
            onChange={(e) => setFilters((p) => ({ ...p, subject: e.target.value, page: 1 }))}
            aria-label="Filter by subject"
            className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.subject} value={s.subject}>
                {s.subject} ({s.count})
              </option>
            ))}
          </select>
          <select
            value={filters.category}
            onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))}
            aria-label="Filter by category"
            className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {loading ? (
        <Loader label="Loading notes..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadNotes} />
      ) : notes.length === 0 ? (
        <EmptyState
          title="No notes found"
          description="Create study notes for lectures, DSA revisions, projects, or interviews."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
            >
              Create Your First Note
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {notes.map((note) => (
              <Card
                key={note._id}
                title={note.title}
                subtitle={`${note.subject}${note.topic ? ` • ${note.topic}` : ''}`}
                action={
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleTogglePin(note)}
                      aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                      className={`p-1.5 rounded hover:bg-slate-100 ${
                        note.isPinned ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      aria-label="Edit note"
                      className="p-1.5 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(note)}
                      aria-label="Delete note"
                      className="p-1.5 rounded text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                }
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="info">{note.category}</Badge>
                    {(note.tags || []).map((tag) => (
                      <Badge key={tag} variant="neutral">#{tag}</Badge>
                    ))}
                  </div>
                  <div className="max-h-36 overflow-hidden">
                    <MarkdownRenderer content={note.content} />
                  </div>
                  <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">
                    Updated {formatDateTime(note.updatedAt)}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => setFilters((p) => ({ ...p, page: nextPage }))}
          />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingNote ? 'Edit Note' : 'Create Note'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Title" htmlFor="note-title" error={formErrors.title} required>
            <input
              id="note-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Dijkstra & Shortest Paths"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Subject" htmlFor="note-subject" error={formErrors.subject} required>
              <input
                id="note-subject"
                type="text"
                value={form.subject}
                onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="DSA / OS / DBMS"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </FormField>
            <FormField label="Topic" htmlFor="note-topic">
              <input
                id="note-topic"
                type="text"
                value={form.topic}
                onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
                placeholder="Graphs"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </FormField>
            <FormField label="Category" htmlFor="note-category">
              <select
                id="note-category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Tags (comma-separated)" htmlFor="note-tags">
            <input
              id="note-tags"
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm((p) => ({ ...p, tagsText: e.target.value }))}
              placeholder="graphs, greedy, revision"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </FormField>

          <FormField
            label="Content (Markdown supported)"
            htmlFor="note-content"
            error={formErrors.content}
            required
          >
            <textarea
              id="note-content"
              rows={6}
              value={form.content}
              onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
              placeholder="Write your study notes here..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isPinned}
              onChange={(e) => setForm((p) => ({ ...p, isPinned: e.target.checked }))}
              className="rounded border-slate-300 text-blue-600"
            />
            Pin this note to top
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingNote ? 'Save Changes' : 'Create Note'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Note"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
