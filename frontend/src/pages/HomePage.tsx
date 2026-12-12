import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client';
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

export const HomePage: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const fetchAllEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get<EventItem[]>('/events');
      setEvents(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load upcoming events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllEvents();
  }, [fetchAllEvents]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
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

      const hasFilters = Object.keys(params).length > 0;
      const { data } = hasFilters
        ? await apiClient.get<EventItem[]>('/events/search', { params })
        : await apiClient.get<EventItem[]>('/events');
      setEvents(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Search failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setSuccessMsg('');
    fetchAllEvents();
  };

  const handleBookingComplete = (booking: BookingItem) => {
    setSelectedEvent(null);
    setSuccessMsg(
      `Confirmed ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for "${booking.event.name}" (${formatCurrency(booking.totalPrice)}).`
    );
    fetchAllEvents();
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
            <span className="w-2 h-2 rounded-full bg-royal-indigo" aria-hidden="true" />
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

      {/* Search & Filter Card */}
      <section aria-label="Search and filter events">
        <form
          onSubmit={handleSearch}
          className="bg-light-surface-card border border-slate-border rounded-md p-gutter-xl box-office-card"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {/* Event Name */}
            <label className="flex flex-col gap-gutter-xs">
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
            <label className="flex flex-col gap-gutter-xs">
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
            <label className="flex flex-col gap-gutter-xs">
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
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-obsidian-ink">Start Date</span>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-sm py-gutter-sm font-mono text-mono-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-obsidian-ink">End Date</span>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-sm py-gutter-sm font-mono text-mono-md text-obsidian-ink focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
                />
              </label>
            </div>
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
