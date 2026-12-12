import { ParsedQs } from 'qs';
import { AppError } from './AppError';
import { EventSearchQuery } from '../validators/event.validator';

export function parsePositiveIntId(rawId: string, label = 'resource'): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label} ID`, 400);
  }
  return id;
}

function parseOptionalNonNegativeNumber(raw: unknown, fieldName: string): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  if (Number.isNaN(num) || num < 0) {
    throw new AppError(`Invalid ${fieldName} parameter`, 400);
  }
  return num;
}

function parseOptionalString(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function parseEventSearchQuery(query: ParsedQs): EventSearchQuery {
  return {
    name: parseOptionalString(query.name),
    venue: parseOptionalString(query.venue),
    category: parseOptionalString(query.category),
    startDate: parseOptionalString(query.startDate),
    endDate: parseOptionalString(query.endDate),
    minPrice: parseOptionalNonNegativeNumber(query.minPrice, 'minPrice'),
    maxPrice: parseOptionalNonNegativeNumber(query.maxPrice, 'maxPrice'),
  };
}
