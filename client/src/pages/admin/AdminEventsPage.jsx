import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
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
import { formatDateTime, statusBadgeVariant } from '../../utils/formatters';

function toLocalInputValue(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const EMPTY_EVENT = {
  title: '',
  description: '',
  type: 'Workshop',
  mode: 'online',
  venue: '',
  link: '',
  organizer: '',
  startDate: '',
  endDate: '',
  registrationDeadline: '',
  capacity: '',
  tagsText: '',
};

export default function AdminEventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [saving, setSaving] = useState(false);

  const [regsModal, setRegsModal] = useState({ open: false, event: null, registrations: [], loading: false });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listEvents();
      setEvents(res.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const openCreate = () => {
    setEditing(null);
    const now = new Date();
    const plus2d = new Date(now.getTime() + 48 * 3600 * 1000);
    const plus2d4h = new Date(plus2d.getTime() + 4 * 3600 * 1000);
    const plus1d = new Date(now.getTime() + 24 * 3600 * 1000);
    setForm({
      ...EMPTY_EVENT,
      startDate: toLocalInputValue(plus2d),
      endDate: toLocalInputValue(plus2d4h),
      registrationDeadline: toLocalInputValue(plus1d),
    });
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditing(ev);
    setForm({
      title: ev.title,
      description: ev.description,
      type: ev.type,
      mode: ev.mode,
      venue: ev.venue || '',
      link: ev.link || '',
      organizer: ev.organizer,
      startDate: toLocalInputValue(ev.startDate),
      endDate: toLocalInputValue(ev.endDate),
      registrationDeadline: toLocalInputValue(ev.registrationDeadline),
      capacity: ev.capacity || '',
      tagsText: (ev.tags || []).join(', '),
    });
    setModalOpen(true);
  };

  const openRegistrations = async (ev) => {
    setRegsModal({ open: true, event: ev, registrations: [], loading: true });
    try {
      const res = await adminApi.eventRegistrations(ev._id);
      setRegsModal({ open: true, event: res.event, registrations: res.registrations || [], loading: false });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load registrations'), 'error');
      setRegsModal({ open: false, event: null, registrations: [], loading: false });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.organizer.trim()) {
      showToast('Title, description, and organizer are required', 'error');
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      mode: form.mode,
      venue: form.venue.trim(),
      link: form.link.trim(),
      organizer: form.organizer.trim(),
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      registrationDeadline: new Date(form.registrationDeadline).toISOString(),
      capacity: form.capacity ? Number(form.capacity) : null,
      tags: form.tagsText.split(',').map((s) => s.trim()).filter(Boolean),
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateEvent(editing._id, payload);
        showToast('Event updated');
      } else {
        await adminApi.createEvent(payload);
        showToast('Event created');
      }
      setModalOpen(false);
      await loadEvents();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save event'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteEvent(deleteTarget._id);
      showToast('Event deleted');
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Delete failed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Event',
      render: (ev) => (
        <div>
          <p className="font-medium text-slate-900">{ev.title}</p>
          <p className="text-xs text-slate-500">{ev.organizer}</p>
        </div>
      ),
    },
    { key: 'type', header: 'Type', render: (ev) => <Badge variant="info">{ev.type}</Badge> },
    { key: 'startDate', header: 'Starts', render: (ev) => <span className="text-xs">{formatDateTime(ev.startDate)}</span> },
    {
      key: 'registrations',
      header: 'Registered',
      render: (ev) => (
        <button
          type="button"
          onClick={() => openRegistrations(ev)}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
        >
          <Users className="w-3.5 h-3.5" />
          <span>{ev.registeredCount || 0}{ev.capacity ? ` / ${ev.capacity}` : ''}</span>
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (ev) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => openEdit(ev)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded">
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setDeleteTarget(ev)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-slate-900">Manage Events</h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Create Event</span>
        </button>
      </div>

      {loading ? <Loader /> : error ? <ErrorMessage message={error} onRetry={loadEvents} /> : <Table columns={columns} data={events} />}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Event' : 'Create Event'} size="lg">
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
            <FormField label="Organizer" required>
              <input
                type="text"
                value={form.organizer}
                onChange={(e) => setForm((p) => ({ ...p, organizer: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Type">
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                {['Hackathon', 'Workshop', 'Competition', 'Seminar', 'Webinar'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Mode">
              <select
                value={form.mode}
                onChange={(e) => setForm((p) => ({ ...p, mode: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
            </FormField>
            <FormField label="Venue (if offline)">
              <input
                type="text"
                value={form.venue}
                onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Link (if online)">
              <input
                type="text"
                value={form.link}
                onChange={(e) => setForm((p) => ({ ...p, link: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Start Date & Time" required>
              <input
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="End Date & Time" required>
              <input
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Registration Deadline" required>
              <input
                type="datetime-local"
                value={form.registrationDeadline}
                onChange={(e) => setForm((p) => ({ ...p, registrationDeadline: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField label="Capacity (optional)">
              <input
                type="number"
                value={form.capacity}
                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
                placeholder="Unlimited"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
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
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-md">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Event'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={regsModal.open}
        onClose={() => setRegsModal({ open: false, event: null, registrations: [], loading: false })}
        title={`Registrations: ${regsModal.event?.title || ''}`}
        size="lg"
      >
        {regsModal.loading ? (
          <Loader />
        ) : regsModal.registrations.length === 0 ? (
          <p className="text-sm text-slate-500">No students have registered for this event yet.</p>
        ) : (
          <ul className="divide-y divide-slate-200 text-sm">
            {regsModal.registrations.map((r) => (
              <li key={r._id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">{r.user?.name || 'User'}</p>
                  <p className="text-xs text-slate-500">{r.user?.email}</p>
                </div>
                <div className="text-right">
                  <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge>
                  <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(r.registeredAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Event"
        message={`Delete "${deleteTarget?.title}" and all its registrations?`}
      />
    </div>
  );
}
