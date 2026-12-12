import { NextFunction, Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { AppError } from '../utils/AppError';
import {
  CreateEventInput,
  EventSearchQuery,
  UpdateEventInput,
} from '../validators/event.validator';

const eventService = new EventService();

function parseIdParam(rawId: string): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid event ID', 400);
  }
  return id;
}

function parseOptionalNumber(raw: unknown, fieldName: string): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  if (Number.isNaN(num) || num < 0) {
    throw new AppError(`Invalid ${fieldName} parameter`, 400);
  }
  return num;
}

export class EventController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.createEvent(req.body as CreateEventInput);
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  }

  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.getUpcomingEvents();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query: EventSearchQuery = {
        name: typeof req.query.name === 'string' ? req.query.name.trim() || undefined : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue.trim() || undefined : undefined,
        category:
          typeof req.query.category === 'string'
            ? req.query.category.trim() || undefined
            : undefined,
        startDate:
          typeof req.query.startDate === 'string'
            ? req.query.startDate.trim() || undefined
            : undefined,
        endDate:
          typeof req.query.endDate === 'string'
            ? req.query.endDate.trim() || undefined
            : undefined,
        minPrice: parseOptionalNumber(req.query.minPrice, 'minPrice'),
        maxPrice: parseOptionalNumber(req.query.maxPrice, 'maxPrice'),
      };

      const events = await eventService.searchEvents(query);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const updated = await eventService.updateEvent(id, req.body as UpdateEventInput);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const result = await eventService.deleteEvent(id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
}
