import { Prisma } from '@prisma/client';
import { AppError } from './AppError';
import { EventSearchQuery } from '../validators/event.validator';

/**
 * Builds a Prisma EventWhereInput object from validated search parameters.
 * Always restricts results to upcoming events (dateTime > now).
 */
export function buildEventSearchWhere(
  query: EventSearchQuery,
  now = new Date()
): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = {};
  const dateFilter: Prisma.DateTimeFilter = { gt: now };

  if (query.name) {
    where.name = { contains: query.name, mode: 'insensitive' };
  }
  if (query.venue) {
    where.venue = { contains: query.venue, mode: 'insensitive' };
  }
  if (query.category) {
    where.category = { equals: query.category, mode: 'insensitive' };
  }

  let start: Date | undefined;
  let end: Date | undefined;

  if (query.startDate) {
    start = new Date(query.startDate);
    if (Number.isNaN(start.getTime())) {
      throw new AppError('Invalid startDate parameter', 400);
    }
    dateFilter.gte = start;
  }

  if (query.endDate) {
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(query.endDate);
    end = new Date(isDateOnly ? `${query.endDate}T23:59:59.999Z` : query.endDate);
    if (Number.isNaN(end.getTime())) {
      throw new AppError('Invalid endDate parameter', 400);
    }
    dateFilter.lte = end;
  }

  if (start && end && start > end) {
    throw new AppError('Start date cannot be after end date', 400);
  }

  where.dateTime = dateFilter;

  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    throw new AppError('Minimum price cannot exceed maximum price', 400);
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(query.minPrice !== undefined && { gte: query.minPrice }),
      ...(query.maxPrice !== undefined && { lte: query.maxPrice }),
    };
  }

  return where;
}
