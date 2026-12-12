import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { EventItem } from '../types';
import { formatBoxOfficeDate, formatCategoryLabel, formatCurrency } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, onBook }) => {
  const isSoldOut = event.seatsAvailable === 0;
  const isPast = new Date(event.dateTime) <= new Date();
  const isLowSeats = !isSoldOut && event.seatsAvailable <= 5;
  const isBookDisabled = isSoldOut || isPast;

  const seatStatusClass = isSoldOut
    ? 'text-crimson-soldout'
    : isLowSeats
      ? 'text-amber-warning'
      : 'text-emerald-available';

  return (
    <article className="bg-light-surface-card border border-slate-border rounded-md box-office-card flex flex-col justify-between h-full transition-transform duration-card-hover ease-card-hover hover:-translate-y-0.5 hover:border-light-outline-strong">
      <div className="p-gutter-xl pb-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-sm mb-gutter-md">
          <div className="flex items-center gap-gutter-sm flex-wrap">
            <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-royal-indigo-tint text-royal-indigo border border-royal-indigo-container font-label text-label-md">
              {formatCategoryLabel(event.category)}
            </span>

            {isSoldOut && (
              <span
                role="status"
                className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-crimson-tint text-crimson-soldout border border-crimson-container font-label text-label-md"
              >
                Sold Out
              </span>
            )}

            {isLowSeats && (
              <span
                role="status"
                className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-amber-tint text-amber-warning border border-amber-container font-label text-label-md"
              >
                Low Seats
              </span>
            )}
          </div>

          <span className="font-mono text-mono-sm text-slate-muted tabular-nums shrink-0">
            {event.eventCode}
          </span>
        </div>

        <h2 className="font-headline text-headline-sm text-obsidian-ink mb-gutter-md">
          {event.name}
        </h2>

        <div className="flex flex-col gap-gutter-xs text-slate-muted">
          <div className="flex items-center gap-gutter-sm">
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-body text-body-sm">{event.venue}</span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-mono text-mono-md tabular-nums">
              {formatBoxOfficeDate(event.dateTime)}
            </span>
          </div>
        </div>
      </div>

      {/* Ticket-Stub Perforation Divider with Side Notches */}
      <div className="relative flex items-center my-gutter-xs">
        <div className="w-3.5 h-3.5 -ml-[7px] rounded-full bg-warm-alabaster border-r border-t border-b border-slate-border shrink-0" />
        <div className="w-full border-t border-dashed border-slate-border" />
        <div className="w-3.5 h-3.5 -mr-[7px] rounded-full bg-warm-alabaster border-l border-t border-b border-slate-border shrink-0" />
      </div>

      <footer className="p-gutter-xl pt-gutter-lg flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span
            className={`font-mono text-mono-lg tabular-nums ${
              isSoldOut ? 'text-slate-muted' : 'text-obsidian-ink'
            }`}
          >
            {formatCurrency(event.ticketPrice)}
          </span>
          <span className={`font-mono text-mono-sm tabular-nums ${seatStatusClass}`}>
            {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
          </span>
        </div>

        <button
          type="button"
          disabled={isBookDisabled}
          onClick={() => onBook(event)}
          className={
            isBookDisabled
              ? 'inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded bg-light-surface-subtle text-slate-muted border border-slate-border font-label text-label-lg cursor-not-allowed'
              : 'inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded bg-royal-indigo text-on-royal-indigo font-label text-label-lg hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-indigo transition-opacity duration-state-change'
          }
        >
          {isPast ? 'Ended' : 'Book'}
        </button>
      </footer>
    </article>
  );
};
