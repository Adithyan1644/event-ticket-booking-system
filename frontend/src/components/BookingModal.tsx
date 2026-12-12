import React, { useState } from 'react';
import { AlertCircle, Calendar, MapPin, Minus, Plus, Ticket, X } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { BookingItem, EventItem } from '../types';
import { formatBoxOfficeDate, formatCurrency } from '../utils/formatters';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: BookingItem) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({ event, onClose, onBooked }) => {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalPrice = tickets * event.ticketPrice;

  const updateTickets = (next: number) => {
    setError('');
    if (Number.isNaN(next)) return;
    const clamped = Math.max(1, Math.min(event.seatsAvailable, Math.floor(next)));
    setTickets(clamped);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await apiClient.post<BookingItem>(`/events/${event.id}/book`, {
        tickets,
      });
      onBooked(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not complete booking'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-ink/40 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md bg-light-surface-card border border-slate-border rounded-md box-office-card overflow-hidden">
        {/* Header */}
        <div className="p-gutter-xl pb-gutter-lg flex items-start justify-between gap-gutter-md">
          <div>
            <span className="font-mono text-mono-sm text-royal-indigo uppercase">
              {event.eventCode} · Box-Office Checkout
            </span>
            <h2 id="booking-modal-title" className="font-headline text-headline-md text-obsidian-ink mt-1">
              {event.name}
            </h2>
            <div className="flex flex-col gap-1 mt-gutter-sm text-slate-muted">
              <span className="inline-flex items-center gap-1.5 font-body text-body-sm">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-mono-md">
                <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {formatBoxOfficeDate(event.dateTime)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-1.5 rounded text-slate-muted hover:bg-light-surface-subtle hover:text-obsidian-ink transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Perforation Divider */}
        <div className="relative flex items-center">
          <div className="w-3.5 h-3.5 -ml-[7px] rounded-full bg-warm-alabaster border-r border-t border-b border-slate-border shrink-0" />
          <div className="w-full border-t border-dashed border-slate-border" />
          <div className="w-3.5 h-3.5 -mr-[7px] rounded-full bg-warm-alabaster border-l border-t border-b border-slate-border shrink-0" />
        </div>

        {/* Body */}
        <form onSubmit={handleConfirmBooking} className="p-gutter-xl pt-gutter-lg flex flex-col gap-gutter-lg">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm p-gutter-md rounded bg-crimson-tint border border-crimson-container text-crimson-soldout font-body text-body-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-md text-obsidian-ink block">
                Ticket Quantity
              </span>
              <span className="font-mono text-mono-sm text-emerald-available">
                {event.seatsAvailable} seats available
              </span>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => updateTickets(tickets - 1)}
                disabled={tickets <= 1}
                aria-label="Decrease ticket count"
                className="w-9 h-9 inline-flex items-center justify-center rounded border border-slate-border bg-light-surface-card text-obsidian-ink hover:bg-light-surface-subtle disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="number"
                min={1}
                max={event.seatsAvailable}
                value={tickets}
                onChange={(e) => updateTickets(Number(e.target.value))}
                className="w-16 text-center rounded border border-slate-border bg-light-surface-card py-1.5 font-mono text-mono-md text-obsidian-ink tabular-nums focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo"
              />

              <button
                type="button"
                onClick={() => updateTickets(tickets + 1)}
                disabled={tickets >= event.seatsAvailable}
                aria-label="Increase ticket count"
                className="w-9 h-9 inline-flex items-center justify-center rounded border border-slate-border bg-light-surface-card text-obsidian-ink hover:bg-light-surface-subtle disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded bg-light-surface-subtle border border-slate-border p-gutter-md flex items-center justify-between">
            <div>
              <span className="font-label text-label-md text-slate-muted block">Total Price</span>
              <span className="font-mono text-mono-sm text-slate-muted tabular-nums">
                {tickets} × {formatCurrency(event.ticketPrice)}
              </span>
            </div>
            <span className="font-mono text-mono-lg text-obsidian-ink tabular-nums">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-gutter-md">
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
              <Ticket className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
