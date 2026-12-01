import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Link2, Users } from 'lucide-react';
import { eventsApi } from '../api/events.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { formatDateTime, statusBadgeVariant } from '../utils/formatters';

const EVENT_TYPES = ['Hackathon', 'Workshop', 'Competition', 'Seminar', 'Webinar'];

export default function EventsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('upcoming'); // upcoming | past | mine
  const [events, setEvents] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filters, setFilters] = useState({ type: '', mode: '', search: '' });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'mine') {
        const res = await eventsApi.mine();
        setMyRegistrations(res.registrations || []);
      } else {
        const res = await eventsApi.list({
          status: tab,
          type: filters.type || undefined,
          mode: filters.mode || undefined,
          search: filters.search.trim() || undefined,
          limit: 30,
        });
        setEvents(res.events || []);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  }, [tab, filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRegister = async (eventId) => {
    setBusyId(eventId);
    try {
      const res = await eventsApi.register(eventId);
      const updated = res.event;
      setEvents((prev) => prev.map((e) => (e._id === eventId ? updated : e)));
      if (selectedEvent?._id === eventId) setSelectedEvent(updated);
      showToast('Successfully registered for event');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Registration failed'), 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleCancel = async (eventId) => {
    setBusyId(eventId);
    try {
      const res = await eventsApi.cancel(eventId);
      const updated = res.event;
      setEvents((prev) => prev.map((e) => (e._id === eventId ? updated : e)));
      if (selectedEvent?._id === eventId) setSelectedEvent(updated);
      if (tab === 'mine') {
        await loadData();
      }
      showToast('Registration cancelled');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not cancel registration'), 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex gap-2">
          {[
            ['upcoming', 'Upcoming Events'],
            ['past', 'Past Events'],
            ['mine', 'My Registrations'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 rounded-md text-sm font-medium ${
                tab === key
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab !== 'mine' && (
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              placeholder="Search events..."
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={filters.type}
              onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-sm"
            >
              <option value="">All Types</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select
              value={filters.mode}
              onChange={(e) => setFilters((p) => ({ ...p, mode: e.target.value }))}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-sm"
            >
              <option value="">All Modes</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <Loader label="Loading events..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadData} />
      ) : tab === 'mine' ? (
        myRegistrations.length === 0 ? (
          <EmptyState
            title="No event registrations yet"
            description="Browse upcoming workshops, hackathons, and competitions to register."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myRegistrations.map((reg) => (
              <Card
                key={reg._id}
                title={reg.event.title}
                subtitle={`Organizer: ${reg.event.organizer}`}
                action={<Badge variant={statusBadgeVariant(reg.status)}>{reg.status}</Badge>}
              >
                <div className="space-y-3 text-sm text-slate-600">
                  <p>{reg.event.description}</p>
                  <p className="text-xs flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>Starts: {formatDateTime(reg.event.startDate)}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Registered on {formatDateTime(reg.registeredAt)}
                  </p>
                  {reg.status === 'registered' && new Date(reg.event.endDate) > new Date() && (
                    <button
                      type="button"
                      disabled={busyId === reg.event._id}
                      onClick={() => handleCancel(reg.event._id)}
                      className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 disabled:opacity-50"
                    >
                      {busyId === reg.event._id ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )
      ) : events.length === 0 ? (
        <EmptyState title="No events match your filters" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((ev) => {
            const deadlinePassed = new Date() > new Date(ev.registrationDeadline);
            const isFull = ev.capacity && ev.registeredCount >= ev.capacity;
            return (
              <Card
                key={ev._id}
                title={ev.title}
                subtitle={`${ev.type} • ${ev.organizer}`}
                action={
                  <div className="flex items-center gap-1.5">
                    <Badge variant={ev.mode === 'online' ? 'info' : 'neutral'}>{ev.mode}</Badge>
                    {ev.isRegistered && <Badge variant="success">Registered</Badge>}
                  </div>
                }
              >
                <div className="space-y-3">
                  <p className="text-sm text-slate-600 line-clamp-3">{ev.description}</p>
                  <div className="space-y-1 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDateTime(ev.startDate)} – {formatDateTime(ev.endDate)}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        {ev.mode === 'offline' ? ev.venue || 'Campus Venue' : 'Online Session'}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {ev.registeredCount} registered
                        {ev.capacity ? ` / ${ev.capacity} capacity (${ev.spotsRemaining} spots left)` : ''}
                      </span>
                    </p>
                    <p>Registration closes: {formatDateTime(ev.registrationDeadline)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                    >
                      Details
                    </button>

                    {ev.isRegistered ? (
                      <button
                        type="button"
                        disabled={busyId === ev._id}
                        onClick={() => handleCancel(ev._id)}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-50"
                      >
                        {busyId === ev._id ? 'Updating...' : 'Cancel Registration'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === ev._id || deadlinePassed || isFull}
                        onClick={() => handleRegister(ev._id)}
                        className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                      >
                        {busyId === ev._id
                          ? 'Registering...'
                          : deadlinePassed
                            ? 'Registration Closed'
                            : isFull
                              ? 'Event Full'
                              : 'Register'}
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || 'Event Details'}
        size="lg"
      >
        {selectedEvent && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant="info">{selectedEvent.type}</Badge>
              <Badge variant="neutral">{selectedEvent.mode}</Badge>
              {(selectedEvent.tags || []).map((t) => (
                <Badge key={t} variant="neutral">#{t}</Badge>
              ))}
            </div>
            <p className="text-slate-700 leading-relaxed">{selectedEvent.description}</p>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1.5 text-xs text-slate-600">
              <p><strong>Organizer:</strong> {selectedEvent.organizer}</p>
              <p><strong>Schedule:</strong> {formatDateTime(selectedEvent.startDate)} to {formatDateTime(selectedEvent.endDate)}</p>
              <p><strong>Registration Deadline:</strong> {formatDateTime(selectedEvent.registrationDeadline)}</p>
              {selectedEvent.venue && <p><strong>Venue:</strong> {selectedEvent.venue}</p>}
              {selectedEvent.link && (
                <p className="flex items-center gap-1">
                  <strong>Link:</strong>
                  <a href={selectedEvent.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1">
                    {selectedEvent.link} <Link2 className="w-3.5 h-3.5" />
                  </a>
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
