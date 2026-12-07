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

function createEmptySubtopic() {
  return {
    title: '',
    description: '',
    timeComplexity: '',
    spaceComplexity: '',
    content: '',
    codeExample: '',
    practiceSlugsText: '',
  };
}

const EMPTY_DSA = {
  title: '',
  order: 1,
  difficultyLevel: 'Beginner',
  description: '',
  videoUrl: '',
  content: '',
  subtopics: [createEmptySubtopic()],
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
  const [previewTopicNotes, setPreviewTopicNotes] = useState(false);
  const [expandedSubIdx, setExpandedSubIdx] = useState(0);
  const [previewSubIdx, setPreviewSubIdx] = useState(null);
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
    setForm({ ...EMPTY_DSA, order: topics.length + 1, subtopics: [createEmptySubtopic()] });
    setPreviewTopicNotes(false);
    setExpandedSubIdx(0);
    setPreviewSubIdx(null);
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      title: t.title,
      order: t.order || 1,
      difficultyLevel: t.difficultyLevel || 'Beginner',
      description: t.description || '',
      videoUrl: t.videoUrl || '',
      content: t.content || '',
      subtopics: (t.subtopics || []).length
        ? t.subtopics.map((s) => ({
            _id: s._id,
            title: s.title || '',
            description: s.description || '',
            timeComplexity: s.timeComplexity || '',
            spaceComplexity: s.spaceComplexity || '',
            content: s.content || '',
            codeExample: s.codeExample || '',
            practiceSlugsText: (s.practiceProblemSlugs || []).join(', '),
          }))
        : [createEmptySubtopic()],
      resourcesText: (t.resources || [])
        .map((r) => `${r.title} | ${r.url} | ${r.type || 'article'}`)
        .join('\n'),
    });
    setPreviewTopicNotes(false);
    setExpandedSubIdx(0);
    setPreviewSubIdx(null);
    setModalOpen(true);
  };

  const updateSubtopic = (idx, key, val) => {
    setForm((prev) => {
      const list = [...prev.subtopics];
      list[idx] = { ...list[idx], [key]: val };
      return { ...prev, subtopics: list };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      showToast('Title and summary description are required', 'error');
      return;
    }

    const subtopics = form.subtopics
      .filter((s) => s.title.trim())
      .map((s) => {
        const sub = {
          title: s.title.trim(),
          description: s.description.trim(),
          timeComplexity: s.timeComplexity.trim(),
          spaceComplexity: s.spaceComplexity.trim(),
          content: s.content,
          codeExample: s.codeExample,
          practiceProblemSlugs: s.practiceSlugsText
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean),
        };
        if (s._id) sub._id = s._id;
        return sub;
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
      videoUrl: form.videoUrl.trim(),
      content: form.content,
      subtopics,
      resources,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateDsa(editing._id, payload);
        showToast('DSA topic & notes updated');
      } else {
        await adminApi.createDsa(payload);
        showToast('DSA topic & notes created');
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
    { key: 'order', header: '#', render: (t) => t.order },
    {
      key: 'title',
      header: 'Topic & Lessons',
      render: (t) => (
        <div>
          <p className="font-medium text-slate-900">{t.title}</p>
          <p className="text-xs text-slate-500">
            {t.subtopics?.length || 0} lessons •{' '}
            {t.content ? 'Has overview notes' : 'No overview notes yet'}
          </p>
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
          <button
            type="button"
            onClick={() => openEdit(t)}
            aria-label={`Edit ${t.title}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-300 rounded hover:bg-slate-50"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Author Content</span>
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(t)}
            aria-label={`Delete ${t.title}`}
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
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Author DSA Topics & Lecture Notes</h2>
          <p className="text-xs text-slate-500">
            Write structured articles, dry runs, complexity analysis, code snippets, and practice links for students.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>New DSA Topic</span>
        </button>
      </div>

      {loading ? <Loader /> : error ? <ErrorMessage message={error} onRetry={loadTopics} /> : <Table columns={columns} data={topics} />}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit DSA Topic: ${editing.title}` : 'Create DSA Topic & Lessons'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Topic Title" required>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Arrays"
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

          <FormField label="Short Summary" required>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>

          <FormField
            label="YouTube Video or Playlist Link (Optional)"
            hint="Optional topic-specific Striver/lecture video URL; otherwise Learnix uses the main DSA playlist."
          >
            <input
              type="url"
              value={form.videoUrl}
              onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
              placeholder="https://www.youtube.com/playlist?list=..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </FormField>

          {/* Topic Overview Notes with Write/Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                Topic Overview Notes & Cheat Sheet (Markdown)
              </label>
              <button
                type="button"
                onClick={() => setPreviewTopicNotes((p) => !p)}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                {previewTopicNotes ? 'Edit Markdown' : 'Preview Notes'}
              </button>
            </div>
            {previewTopicNotes ? (
              <div className="p-4 border border-slate-200 rounded-md bg-slate-50 max-h-60 overflow-y-auto">
                <MarkdownRenderer content={form.content || '_No overview notes written yet._'} />
              </div>
            ) : (
              <textarea
                rows={5}
                value={form.content}
                onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="Write topic intuition, complexity table, and core patterns in Markdown..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
              />
            )}
          </div>

          {/* Subtopic Lessons Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                Subtopic Lessons ({form.subtopics.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = form.subtopics.length;
                  setForm((p) => ({ ...p, subtopics: [...p.subtopics, createEmptySubtopic()] }));
                  setExpandedSubIdx(nextIdx);
                }}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                + Add Lesson
              </button>
            </div>

            {form.subtopics.map((sub, idx) => {
              const isExpanded = expandedSubIdx === idx;
              const isPreview = previewSubIdx === idx;
              return (
                <div key={idx} className="border border-slate-200 rounded-md bg-slate-50 overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedSubIdx(isExpanded ? -1 : idx)}
                      className="flex items-center gap-2 text-left flex-1 text-sm font-medium text-slate-900"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      <span>Lesson {idx + 1}: {sub.title || '(Untitled Lesson)'}</span>
                    </button>
                    {form.subtopics.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            subtopics: p.subtopics.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="p-3.5 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormField label="Lesson Title" required>
                          <input
                            type="text"
                            value={sub.title}
                            onChange={(e) => updateSubtopic(idx, 'title', e.target.value)}
                            placeholder="e.g. Two Pointers Pattern"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-sm"
                          />
                        </FormField>
                        <FormField label="Short Summary">
                          <input
                            type="text"
                            value={sub.description}
                            onChange={(e) => updateSubtopic(idx, 'description', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-sm"
                          />
                        </FormField>
                        <FormField label="Time Complexity">
                          <input
                            type="text"
                            value={sub.timeComplexity}
                            onChange={(e) => updateSubtopic(idx, 'timeComplexity', e.target.value)}
                            placeholder="O(n)"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                          />
                        </FormField>
                        <FormField label="Space Complexity">
                          <input
                            type="text"
                            value={sub.spaceComplexity}
                            onChange={(e) => updateSubtopic(idx, 'spaceComplexity', e.target.value)}
                            placeholder="O(1)"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                          />
                        </FormField>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-medium text-slate-700">
                            Lesson Notes (Intuition, Approach, Dry Run, Edge Cases — Markdown)
                          </label>
                          <button
                            type="button"
                            onClick={() => setPreviewSubIdx(isPreview ? null : idx)}
                            className="text-xs text-blue-600 hover:underline"
                          >
                            {isPreview ? 'Edit' : 'Preview'}
                          </button>
                        </div>
                        {isPreview ? (
                          <div className="p-3 bg-white border border-slate-200 rounded max-h-52 overflow-y-auto">
                            <MarkdownRenderer content={sub.content || '_Empty_'} />
                          </div>
                        ) : (
                          <textarea
                            rows={5}
                            value={sub.content}
                            onChange={(e) => updateSubtopic(idx, 'content', e.target.value)}
                            placeholder="### Intuition&#10;Explain how it works..."
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                          />
                        )}
                      </div>

                      <FormField label="Code Example (C++ / Python / JS)">
                        <textarea
                          rows={4}
                          value={sub.codeExample}
                          onChange={(e) => updateSubtopic(idx, 'codeExample', e.target.value)}
                          placeholder="// Paste reference implementation..."
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                        />
                      </FormField>

                      <FormField label="Linked Practice Problem Slugs (comma-separated, optional)">
                        <input
                          type="text"
                          value={sub.practiceSlugsText}
                          onChange={(e) => updateSubtopic(idx, 'practiceSlugsText', e.target.value)}
                          placeholder="two-sum-indices, maximum-subarray-kadane"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                        />
                      </FormField>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <FormField label="Optional External Reference Links (Title | URL | type — optional)">
            <textarea
              rows={2}
              value={form.resourcesText}
              onChange={(e) => setForm((p) => ({ ...p, resourcesText: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-md">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Publish Topic & Notes'}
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
