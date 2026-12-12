import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Edit3, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { EventItem } from '../types';
import { formatBoxOfficeDate, formatCategoryLabel, formatCurrency } from '../utils/formatters';
import { AdminEventFormModal } from '../components/AdminEventFormModal';

export const AdminPage: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);

  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});

  const fetchEvents = useCallback(async () => {
    setLoading(true);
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
    fetchEvents();
  };

  const handleAddSeats = async (event: EventItem) => {
    const raw = seatInputs[event.id] ?? '';
    const seats = Number(raw);
    setError('');
    setSuccessMsg('');

    try {
      const { data } = await apiClient.post<EventItem>(`/events/${event.id}/add-seats`, {
        seats,
      });
      setSeatInputs((prev) => ({ ...prev, [event.id]: '' }));
      setSuccessMsg(
        `Added ${seats} seat${seats > 1 ? 's' : ''} to "${event.name}". Available seats: ${data.seatsAvailable}.`
      );
      await fetchEvents();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to add seats'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setError('');
    setSuccessMsg('');
    try {
      await apiClient.delete(`/events/${deletingEvent.id}`);
      setSuccessMsg(`Deleted event "${deletingEvent.name}" (${deletingEvent.eventCode}).`);
      setDeletingEvent(null);
      await fetchEvents();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete event'));
      setDeletingEvent(null);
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

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-royal-indigo text-on-royal-indigo font-label text-label-lg hover:opacity-95 shrink-0"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Create Event</span>
        </button>
      </section>

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-gutter-sm p-gutter-md rounded-md bg-emerald-tint border border-emerald-container text-emerald-available font-body text-body-md box-office-card"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-gutter-sm p-gutter-md rounded-md bg-crimson-tint border border-crimson-container text-crimson-soldout font-body text-body-md box-office-card"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Events Management Table */}
      <section className="bg-light-surface-card border border-slate-border rounded-md box-office-card overflow-hidden">
        {loading ? (
          <div className="p-gutter-xl font-body text-body-md text-slate-muted">
            Loading box-office ledger...
          </div>
        ) : events.length === 0 ? (
          <div className="p-gutter-xl text-center">
            <p className="font-headline text-headline-sm text-obsidian-ink">No upcoming events</p>
            <p className="font-body text-body-md text-slate-muted mt-1">
              Click &ldquo;Create Event&rdquo; above to publish your first listing.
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
                {events.map((event) => (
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
                          className="w-20 rounded border border-slate-border bg-light-surface-card px-2 py-1 font-mono text-mono-md text-obsidian-ink tabular-nums focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(event)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-tint text-emerald-available border border-emerald-container font-label text-label-md hover:bg-emerald-available hover:text-on-emerald transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add</span>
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-ink/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-event-title"
        >
          <div className="w-full max-w-md bg-light-surface-card border border-slate-border rounded-md p-gutter-xl box-office-card">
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
                onClick={handleConfirmDelete}
                className="px-gutter-xl py-gutter-sm rounded bg-crimson-soldout text-on-crimson font-label text-label-lg hover:opacity-95"
              >
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
