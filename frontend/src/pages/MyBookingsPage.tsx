import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Calendar, CheckCircle2, Clock, MapPin, Ticket, X, XCircle } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
import { BookingItem } from '../types';
import { formatBoxOfficeDate, formatCategoryLabel, formatCurrency } from '../utils/formatters';
import { ModalFrame } from '../components/ModalFrame';

type BookingFilter = 'ALL' | 'CONFIRMED' | 'CANCELLED';

export const MyBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<BookingFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmBooking, setConfirmBooking] = useState<BookingItem | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const fetchBookings = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get<BookingItem[]>('/bookings/me');
      setBookings(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your bookings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const counts = useMemo(
    () => ({
      ALL: bookings.length,
      CONFIRMED: bookings.filter((b) => b.status === 'CONFIRMED').length,
      CANCELLED: bookings.filter((b) => b.status === 'CANCELLED').length,
    }),
    [bookings]
  );

  const visibleBookings = useMemo(() => {
    if (statusFilter === 'ALL') return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const handleConfirmCancel = async () => {
    if (!confirmBooking) return;
    setCancellingId(confirmBooking.id);
    setError('');
    setSuccessMsg('');
    try {
      await apiClient.post(`/bookings/${confirmBooking.id}/cancel`);
      setSuccessMsg(
        `Cancelled ${confirmBooking.tickets} ticket${confirmBooking.tickets > 1 ? 's' : ''} for "${confirmBooking.event.name}". Seats have been returned to availability.`
      );
      setBookings((prev) =>
        prev.map((b) => (b.id === confirmBooking.id ? { ...b, status: 'CANCELLED' } : b))
      );
      setConfirmBooking(null);
      fetchBookings({ silent: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to cancel booking'));
      setConfirmBooking(null);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <>
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg text-obsidian-ink">My Bookings</h1>
          <p className="font-body text-body-md text-slate-muted max-w-prose">
            Review your confirmed box-office reservations, receipts, and cancel eligible passes
            before event start.
          </p>
        </div>

        {/* Status Filter Pills */}
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-light-surface-card border border-slate-border box-office-card shrink-0">
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as BookingFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1 rounded-full font-mono text-mono-sm transition-colors ${
                statusFilter === tab
                  ? 'bg-royal-indigo text-on-royal-indigo'
                  : 'text-slate-muted hover:text-obsidian-ink'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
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

      {/* Bookings List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-56 rounded-md bg-light-surface-card border border-slate-border animate-pulse"
            />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="bg-light-surface-card border border-slate-border rounded-md p-gutter-xl text-center box-office-card">
          <Ticket className="w-8 h-8 text-royal-indigo mx-auto mb-gutter-sm" aria-hidden="true" />
          <h2 className="font-headline text-headline-sm text-obsidian-ink">
            {bookings.length === 0 ? 'No bookings yet' : `No ${statusFilter.toLowerCase()} bookings`}
          </h2>
          <p className="font-body text-body-md text-slate-muted mt-1 mb-gutter-lg">
            {bookings.length === 0
              ? 'Explore upcoming events and reserve your first box-office pass.'
              : 'Switch the filter above or explore upcoming events.'}
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-gutter-xl py-gutter-sm rounded bg-royal-indigo text-on-royal-indigo font-label text-label-lg hover:opacity-95"
          >
            Browse Upcoming Events
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl items-stretch">
          {visibleBookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            const hasEventStarted = new Date(booking.event.dateTime) <= new Date();
            const canCancel = isConfirmed && !hasEventStarted;

            return (
              <article
                key={booking.id}
                className="bg-light-surface-card border border-slate-border rounded-md box-office-card flex flex-col justify-between"
              >
                <div className="p-gutter-xl pb-gutter-lg">
                  <div className="flex items-center justify-between gap-gutter-sm mb-gutter-md">
                    <div className="flex items-center gap-gutter-sm flex-wrap">
                      <span
                        className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-full border font-label text-label-md ${
                          isConfirmed
                            ? 'bg-emerald-tint text-emerald-available border-emerald-container'
                            : 'bg-crimson-tint text-crimson-soldout border-crimson-container'
                        }`}
                      >
                        {booking.status}
                      </span>

                      <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-royal-indigo-tint text-royal-indigo border border-royal-indigo-container font-label text-label-md">
                        {formatCategoryLabel(booking.event.category)}
                      </span>
                    </div>

                    <span className="font-mono text-mono-sm text-slate-muted tabular-nums">
                      {booking.event.eventCode} · #{booking.id}
                    </span>
                  </div>

                  <h2 className="font-headline text-headline-sm text-obsidian-ink mb-gutter-md">
                    {booking.event.name}
                  </h2>

                  <div className="flex flex-col gap-gutter-xs text-slate-muted">
                    <div className="flex items-center gap-gutter-sm">
                      <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="font-body text-body-sm">{booking.event.venue}</span>
                    </div>
                    <div className="flex items-center gap-gutter-sm">
                      <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="font-mono text-mono-md tabular-nums">
                        Event: {formatBoxOfficeDate(booking.event.dateTime)}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-sm">
                      <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="font-mono text-mono-md tabular-nums">
                        Booked: {formatBoxOfficeDate(booking.bookedAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Perforation Divider */}
                <div className="relative flex items-center my-gutter-xs">
                  <div className="w-3.5 h-3.5 -ml-[7px] rounded-full bg-warm-alabaster border-r border-t border-b border-slate-border shrink-0" />
                  <div className="w-full border-t border-dashed border-slate-border" />
                  <div className="w-3.5 h-3.5 -mr-[7px] rounded-full bg-warm-alabaster border-l border-t border-b border-slate-border shrink-0" />
                </div>

                <footer className="p-gutter-xl pt-gutter-lg flex items-center justify-between gap-gutter-md">
                  <div className="flex items-baseline gap-gutter-lg">
                    <div>
                      <span className="font-mono text-mono-sm text-slate-muted uppercase block">
                        Tickets
                      </span>
                      <span className="font-mono text-mono-lg text-obsidian-ink tabular-nums">
                        {booking.tickets}
                      </span>
                    </div>
                    <div>
                      <span className="font-mono text-mono-sm text-slate-muted uppercase block">
                        Total Paid
                      </span>
                      <span className="font-mono text-mono-lg text-obsidian-ink tabular-nums">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                    </div>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => setConfirmBooking(booking)}
                      className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-crimson-tint text-crimson-soldout border border-crimson-container font-label text-label-lg hover:bg-crimson-soldout hover:text-on-crimson transition-colors duration-state-change"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmBooking && (
        <ModalFrame labelledBy="cancel-dialog-title" onClose={() => setConfirmBooking(null)}>
          <div className="p-gutter-xl">
            <h2 id="cancel-dialog-title" className="font-headline text-headline-md text-obsidian-ink">
              Cancel Reservation?
            </h2>
            <p className="font-body text-body-md text-slate-muted mt-gutter-sm">
              Are you sure you want to cancel{' '}
              <strong className="text-obsidian-ink">
                {confirmBooking.tickets} ticket{confirmBooking.tickets > 1 ? 's' : ''}
              </strong>{' '}
              for <strong className="text-obsidian-ink">{confirmBooking.event.name}</strong>? Those
              seats will immediately be released back to the box office.
            </p>

            <div className="flex items-center justify-end gap-gutter-md mt-gutter-xl">
              <button
                type="button"
                onClick={() => setConfirmBooking(null)}
                className="px-gutter-lg py-gutter-sm rounded bg-light-surface-card text-obsidian-ink border border-slate-border font-label text-label-lg hover:bg-light-surface-subtle"
              >
                Keep Pass
              </button>
              <button
                type="button"
                disabled={cancellingId === confirmBooking.id}
                onClick={handleConfirmCancel}
                className="px-gutter-xl py-gutter-sm rounded bg-crimson-soldout text-on-crimson font-label text-label-lg hover:opacity-95 disabled:opacity-60"
              >
                {cancellingId === confirmBooking.id ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </ModalFrame>
      )}
    </>
  );
};
