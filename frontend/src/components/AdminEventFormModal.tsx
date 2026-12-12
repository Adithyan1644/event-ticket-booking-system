import React, { useState } from 'react';
import { AlertCircle, Save, X } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { EventItem } from '../types';

interface AdminEventFormModalProps {
  initialEvent: EventItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const AdminEventFormModal: React.FC<AdminEventFormModalProps> = ({
  initialEvent,
  onClose,
  onSaved,
}) => {
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState(initialEvent?.eventCode || '');
  const [name, setName] = useState(initialEvent?.name || '');
  const [venue, setVenue] = useState(initialEvent?.venue || '');
  const [category, setCategory] = useState(initialEvent?.category || 'concert');
  const [dateTime, setDateTime] = useState(toDatetimeLocalValue(initialEvent?.dateTime));
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : ''
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    initialEvent ? String(initialEvent.seatsAvailable) : ''
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        dateTime: new Date(dateTime).toISOString(),
        ticketPrice: Number(ticketPrice),
        seatsAvailable: Number(seatsAvailable),
      };

      if (isEditing && initialEvent) {
        await apiClient.put(`/events/${initialEvent.id}`, payload);
        onSaved(`Updated event "${payload.name}" (${payload.eventCode}).`);
      } else {
        await apiClient.post('/events', payload);
        onSaved(`Created event "${payload.name}" (${payload.eventCode}).`);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save event'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-ink/40 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-event-modal-title"
    >
      <div className="w-full max-w-lg bg-light-surface-card border border-slate-border rounded-md box-office-card overflow-hidden">
        <div className="p-gutter-xl pb-gutter-lg flex items-center justify-between border-b border-slate-border">
          <div>
            <span className="font-mono text-mono-sm text-royal-indigo uppercase">
              {isEditing ? 'Edit Box-Office Listing' : 'New Box-Office Listing'}
            </span>
            <h2 id="admin-event-modal-title" className="font-headline text-headline-md text-obsidian-ink mt-0.5">
              {isEditing ? `Update ${initialEvent?.eventCode}` : 'Create Upcoming Event'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="p-1.5 rounded text-slate-muted hover:bg-light-surface-subtle hover:text-obsidian-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-gutter-xl flex flex-col gap-gutter-lg">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm p-gutter-md rounded bg-crimson-tint border border-crimson-container text-crimson-soldout font-body text-body-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-obsidian-ink">Event Code</span>
              <input
                type="text"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="EVT-301"
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-mono text-mono-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-obsidian-ink">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-obsidian-ink">Event Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Symphony Night Live"
              className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-obsidian-ink">Venue</span>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Grand Symphony Hall, Boston"
              className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs sm:col-span-1">
              <span className="font-label text-label-md text-obsidian-ink">Price ($)</span>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                placeholder="95"
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-mono text-mono-md text-obsidian-ink tabular-nums focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs sm:col-span-1">
              <span className="font-label text-label-md text-obsidian-ink">Seats</span>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                placeholder="150"
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-mono text-mono-md text-obsidian-ink tabular-nums focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs sm:col-span-1">
              <span className="font-label text-label-md text-obsidian-ink">Date & Time</span>
              <input
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-sm py-gutter-sm font-mono text-mono-sm text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-gutter-md pt-gutter-sm border-t border-slate-border">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-lg py-gutter-sm rounded bg-light-surface-card text-obsidian-ink border border-slate-border font-label text-label-lg hover:bg-light-surface-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-royal-indigo text-on-royal-indigo font-label text-label-lg hover:opacity-95 disabled:opacity-60"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
