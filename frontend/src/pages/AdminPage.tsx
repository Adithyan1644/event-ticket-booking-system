import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Edit3, Plus, PlusCircle, Search, Trash2, X } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { EventItem } from '../types';
import { formatBoxOfficeDate, formatCategoryLabel, formatCurrency } from '../utils/formatters';
import { AdminEventFormModal } from '../components/AdminEventFormModal';
import { ModalFrame } from '../components/ModalFrame';

export const AdminPage: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [quickFilter, setQuickFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);

  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [addingSeatId, setAddingSeatId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEvents = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get<EventItem[]>('/events');
      setEvents(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const filteredEvents = useMemo(() => {
    const q = quickFilter.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.eventCode.toLowerCase().includes(q) ||
        ev.name.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
    );
  }, [events, quickFilter]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setShowFormModal(true);
  };

  const handleOpenEdit = (event: EventItem) => {
    setEditingEvent(event);
    setShowFormModal(true);
  };

  const handleSaved = (msg: string) => {
    setShowFormModal(false);
    setEditingEvent(null);
    setSuccessMsg(msg);
    setError('');
    fetchEvents({ silent: true });
  };

  const handleAddSeats = async (event: EventItem) => {
    const raw = seatInputs[event.id] ?? '';
    const seats = Number(raw);
    setError('');
    setSuccessMsg('');
    setAddingSeatId(event.id);

    try {
      const { data } = await apiClient.post<EventItem>(`/events/${event.id}/add-seats`, {
        seats,
      });
      setSeatInputs((prev) => ({ ...prev, [event.id]: '' }));
      setEvents((prev) => prev.map((ev) => (ev.id === event.id ? data : ev)));
      setSuccessMsg(
        `Added ${seats} seat${seats > 1 ? 's' : ''} to "${event.name}". Available seats: ${data.seatsAvailable}.`
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to add seats'));
    } finally {
      setAddingSeatId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setError('');
    setSuccessMsg('');
    setDeleting(true);
    try {
      await apiClient.delete(`/events/${deletingEvent.id}`);
      setSuccessMsg(`Deleted event "${deletingEvent.name}" (${deletingEvent.eventCode}).`);
      setEvents((prev) => prev.filter((ev) => ev.id !== deletingEvent.id));
      setDeletingEvent(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete event'));
      setDeletingEvent(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg text-obsidian-ink">Admin Box-Office Ledger</h1>
          <p className="font-body text-body-md text-slate-muted max-w-prose">
            Create new listings, update event details, release additional seats, or remove
            cancelled runs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-slate-muted absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={quickFilter}
              onChange={(e) => setQuickFilter(e.target.value)}
              placeholder="Filter ledger..."
              aria-label="Filter admin ledger"
              className="w-56 rounded bg-light-surface-card border border-slate-border pl-9 pr-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink placeholder:text-slate-muted focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-royal-indigo text-on-royal-indigo font-label text-label-lg hover:opacity-95 shrink-0"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Create Event</span>
          </button>
        </div>
      </section>

      {successMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-emerald-tint border border-emerald-container text-emerald-available font-body text-body-md box-office-card"
        >
          <div className="flex items-center gap-gutter-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-emerald-container/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-crimson-tint border border-crimson-container text-crimson-soldout font-body text-body-md box-office-card"
        >
          <div className="flex items-center gap-gutter-sm">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="p-1 rounded hover:bg-crimson-container/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Events Management Table */}
      <section className="bg-light-surface-card border border-slate-border rounded-md box-office-card overflow-hidden">
        {loading ? (
          <div className="p-gutter-xl font-body text-body-md text-slate-muted">
            Loading box-office ledger...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-gutter-xl text-center">
            <p className="font-headline text-headline-sm text-obsidian-ink">
              {events.length === 0 ? 'No upcoming events' : 'No matching ledger entries'}
            </p>
            <p className="font-body text-body-md text-slate-muted mt-1">
              {events.length === 0
                ? 'Click "Create Event" above to publish your first listing.'
                : 'Clear your quick filter to see all events.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-border bg-light-surface-subtle font-mono text-mono-sm text-slate-muted uppercase">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Event & Venue</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Seats</th>
                  <th className="py-3 px-4">Add Seats</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-border">
                {filteredEvents.map((event) => (
                  <tr key={event.id} className="hover:bg-warm-alabaster/70 transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <span className="font-mono text-mono-sm text-royal-indigo bg-royal-indigo-tint border border-royal-indigo-container px-2 py-0.5 rounded-full">
                        {event.eventCode}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="font-headline text-label-lg text-obsidian-ink">{event.name}</div>
                      <div className="font-body text-body-sm text-slate-muted">
                        {event.venue} · {formatCategoryLabel(event.category)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top font-mono text-mono-md text-slate-muted tabular-nums whitespace-nowrap">
                      {formatBoxOfficeDate(event.dateTime)}
                    </td>

                    <td className="py-3.5 px-4 align-top font-mono text-mono-md text-obsidian-ink tabular-nums">
                      {formatCurrency(event.ticketPrice)}
                    </td>

                    <td className="py-3.5 px-4 align-top font-mono text-mono-md tabular-nums">
                      <span
                        className={
                          event.seatsAvailable === 0
                            ? 'text-crimson-soldout font-semibold'
                            : 'text-emerald-available font-semibold'
                        }
                      >
                        {event.seatsAvailable}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          placeholder="50"
                          aria-label={`Add seats for ${event.name}`}
                          value={seatInputs[event.id] ?? ''}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddSeats(event);
                            }
                          }}
                          className="w-20 rounded border border-slate-border bg-light-surface-card px-2 py-1 font-mono text-mono-md text-obsidian-ink tabular-nums focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
                        />
                        <button
                          type="button"
                          disabled={addingSeatId === event.id}
                          onClick={() => handleAddSeats(event)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-tint text-emerald-available border border-emerald-container font-label text-label-md hover:bg-emerald-available hover:text-on-emerald disabled:opacity-50 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{addingSeatId === event.id ? '...' : 'Add'}</span>
                        </button>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(event)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-surface-card text-obsidian-ink border border-slate-border font-label text-label-md hover:bg-light-surface-subtle"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEvent(event)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-crimson-tint text-crimson-soldout border border-crimson-container font-label text-label-md hover:bg-crimson-soldout hover:text-on-crimson transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showFormModal && (
        <AdminEventFormModal
          initialEvent={editingEvent}
          onClose={() => {
            setShowFormModal(false);
            setEditingEvent(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {deletingEvent && (
        <ModalFrame labelledBy="delete-event-title" onClose={() => setDeletingEvent(null)}>
          <div className="p-gutter-xl">
            <h2 id="delete-event-title" className="font-headline text-headline-md text-obsidian-ink">
              Delete Event?
            </h2>
            <p className="font-body text-body-md text-slate-muted mt-gutter-sm">
              Are you sure you want to permanently delete{' '}
              <strong className="text-obsidian-ink">{deletingEvent.name}</strong> (
              <span className="font-mono">{deletingEvent.eventCode}</span>)?
            </p>
            <div className="flex items-center justify-end gap-gutter-md mt-gutter-xl">
              <button
                type="button"
                onClick={() => setDeletingEvent(null)}
                className="px-gutter-lg py-gutter-sm rounded bg-light-surface-card text-obsidian-ink border border-slate-border font-label text-label-lg hover:bg-light-surface-subtle"
              >
                Keep Event
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-gutter-xl py-gutter-sm rounded bg-crimson-soldout text-on-crimson font-label text-label-lg hover:opacity-95 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Event'}
              </button>
            </div>
          </div>
        </ModalFrame>
      )}
    </>
  );
};
