import { NextFunction, Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { parseEventSearchQuery, parsePositiveIntId } from '../utils/requestParams';
import { CreateEventInput, UpdateEventInput } from '../validators/event.validator';

const eventService = new EventService();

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
      const query = parseEventSearchQuery(req.query);
      const events = await eventService.searchEvents(query);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parsePositiveIntId(req.params.id, 'event');
      const updated = await eventService.updateEvent(id, req.body as UpdateEventInput);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parsePositiveIntId(req.params.id, 'event');
      const result = await eventService.deleteEvent(id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
}
