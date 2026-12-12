import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, X } from 'lucide-react';
import { apiClient, getApiErrorMessage, isRequestCanceled } from '../api/client';
import { BookingItem, EventItem, EventSearchFilters } from '../types';
import { EventCard } from '../components/EventCard';
import { BookingModal } from '../components/BookingModal';
import { formatCurrency } from '../utils/formatters';

const INITIAL_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: 'All',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function buildSearchParams(filters: EventSearchFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.name.trim()) params.name = filters.name.trim();
  if (filters.venue.trim()) params.venue = filters.venue.trim();
  if (filters.category && filters.category !== 'All') {
    params.category = filters.category.toLowerCase();
  }
  if (filters.startDate) params.startDate = filters.startDate;
  if (filters.endDate) params.endDate = filters.endDate;
  if (filters.minPrice !== '') params.minPrice = filters.minPrice;
  if (filters.maxPrice !== '') params.maxPrice = filters.maxPrice;
  return params;
}

export const HomePage: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const isInitialMount = useRef(true);

  const runFetch = useCallback(
    async (activeFilters: EventSearchFilters, { silent = false } = {}) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (!silent) setSearching(true);
      setError('');

      try {
        const params = buildSearchParams(activeFilters);
        const hasFilters = Object.keys(params).length > 0;
        const { data } = hasFilters
          ? await apiClient.get<EventItem[]>('/events/search', {
              params,
              signal: controller.signal,
            })
          : await apiClient.get<EventItem[]>('/events', {
              signal: controller.signal,
            });
        setEvents(data);
      } catch (err) {
        if (!isRequestCanceled(err)) {
          setError(getApiErrorMessage(err, 'Failed to load upcoming events'));
        }
      } finally {
        setLoading(false);
        setSearching(false);
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    runFetch(INITIAL_FILTERS);
    return () => abortRef.current?.abort();
  }, [runFetch]);

  // Smooth 280ms debounced live filtering whenever filters change
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      runFetch(filters, { silent: true });
    }, 280);
    return () => clearTimeout(timer);
  }, [filters, runFetch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    runFetch(filters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setSuccessMsg('');
    runFetch(INITIAL_FILTERS);
  };

  const handleBookingComplete = (booking: BookingItem) => {
    setSelectedEvent(null);
    setSuccessMsg(
      `Confirmed ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for "${booking.event.name}" (${formatCurrency(booking.totalPrice)}).`
    );
    // Immediately update seats locally for zero-lag UX, then silently verify from DB
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === booking.eventId
          ? { ...ev, seatsAvailable: Math.max(0, ev.seatsAvailable - booking.tickets) }
          : ev
      )
    );
    runFetch(filters, { silent: true });
  };

  return (
    <>
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg text-obsidian-ink">Upcoming Events</h1>
          <p className="font-body text-body-md text-slate-muted max-w-prose">
            Reserve verified box-office seats across live concerts, industry conferences,
            championship fixtures, and repertory theatre.
          </p>
        </div>

        <div className="shrink-0">
          <span
            role="status"
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-surface-card text-obsidian-ink border border-slate-border font-mono text-mono-md tabular-nums box-office-card"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                searching ? 'bg-amber-warning animate-pulse' : 'bg-royal-indigo'
              }`}
              aria-hidden="true"
            />
            <span>
              {events.length} upcoming {events.length === 1 ? 'event' : 'events'}
            </span>
          </span>
        </div>
      </section>

      {/* Feedback Alerts */}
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

      {/* Search & Filter Card (12-column grid for crisp date input spacing) */}
      <section aria-label="Search and filter events">
        <form
          onSubmit={handleSearchSubmit}
          className="bg-light-surface-card border border-slate-border rounded-md p-gutter-xl box-office-card"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-gutter-lg">
            {/* Event Name */}
            <label className="flex flex-col gap-gutter-xs lg:col-span-3">
              <span className="font-label text-label-md text-obsidian-ink">Event Name</span>
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-slate-muted absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.name}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  placeholder="Search title or artist..."
                  className="w-full rounded bg-light-surface-card border border-slate-border pl-9 pr-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink placeholder:text-slate-muted focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
                />
              </div>
            </label>

            {/* Venue */}
            <label className="flex flex-col gap-gutter-xs lg:col-span-3">
              <span className="font-label text-label-md text-obsidian-ink">Venue</span>
              <input
                type="text"
                value={filters.venue}
                onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                placeholder="Hall, arena, or city..."
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink placeholder:text-slate-muted focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
              />
            </label>

            {/* Category */}
            <label className="flex flex-col gap-gutter-xs lg:col-span-2">
              <span className="font-label text-label-md text-obsidian-ink">Category</span>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
              >
                <option value="All">All</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </label>

            {/* Date Range */}
            <label className="flex flex-col gap-gutter-xs lg:col-span-2">
              <span className="font-label text-label-md text-obsidian-ink">Start Date</span>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-sm py-gutter-sm font-mono text-mono-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs lg:col-span-2">
              <span className="font-label text-label-md text-obsidian-ink">End Date</span>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-sm py-gutter-sm font-mono text-mono-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
              />
            </label>
          </div>

          {/* Second row: Price Range + Actions */}
          <div className="mt-gutter-lg pt-gutter-lg border-t border-slate-border flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-lg">
            <div className="grid grid-cols-2 gap-gutter-md w-full sm:w-80">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-obsidian-ink">Min Price ($)</span>
                <input
                  type="number"
                  min="0"
                  value={filters.minPrice}
                  onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                  placeholder="0"
                  className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-mono text-mono-md text-obsidian-ink tabular-nums placeholder:text-slate-muted focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-obsidian-ink">Max Price ($)</span>
                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                  placeholder="500"
                  className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-mono text-mono-md text-obsidian-ink tabular-nums placeholder:text-slate-muted focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center gap-gutter-md shrink-0">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-card text-obsidian-ink border border-slate-border font-label text-label-lg hover:bg-light-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-indigo transition-colors duration-state-change"
              >
                Reset
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-royal-indigo text-on-royal-indigo font-label text-label-lg hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-indigo focus-visible:ring-offset-2 transition-opacity duration-state-change"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Events Grid */}
      <section aria-label="Upcoming events list">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-xl">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-64 rounded-md bg-light-surface-card border border-slate-border animate-pulse"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-light-surface-card border border-slate-border rounded-md p-gutter-xl text-center box-office-card">
            <p className="font-headline text-headline-sm text-obsidian-ink">
              No matching upcoming events found
            </p>
            <p className="font-body text-body-md text-slate-muted mt-1">
              Try clearing your search filters or check back later for new box-office releases.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-xl items-stretch">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
            ))}
          </div>
        )}
      </section>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBookingComplete}
        />
      )}
    </>
  );
};
