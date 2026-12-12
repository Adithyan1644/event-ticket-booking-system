import { Prisma } from '@prisma/client';
import { EventRepository } from '../repositories/event.repository';
import { AppError } from '../utils/AppError';
import { buildEventSearchWhere } from '../utils/eventQueryBuilder';
import {
  CreateEventInput,
  EventSearchQuery,
  UpdateEventInput,
} from '../validators/event.validator';

export class EventService {
  private eventRepository: EventRepository;

  constructor(eventRepository = new EventRepository()) {
    this.eventRepository = eventRepository;
  }

  async createEvent(input: CreateEventInput) {
    const existing = await this.eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new AppError(`Event code "${input.eventCode}" already exists`, 409);
    }

    return this.eventRepository.create({
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: new Date(input.dateTime),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  async getUpcomingEvents() {
    return this.eventRepository.findUpcoming(new Date());
  }

  async searchEvents(query: EventSearchQuery) {
    const where = buildEventSearchWhere(query);
    return this.eventRepository.search(where);
  }

  async updateEvent(id: number, input: UpdateEventInput) {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    if (input.eventCode && input.eventCode !== existingEvent.eventCode) {
      const codeOwner = await this.eventRepository.findByEventCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new AppError(`Event code "${input.eventCode}" already exists`, 409);
      }
    }

    const updateData: Prisma.EventUpdateInput = {
      ...(input.eventCode !== undefined && { eventCode: input.eventCode }),
      ...(input.name !== undefined && { name: input.name }),
      ...(input.venue !== undefined && { venue: input.venue }),
      ...(input.category !== undefined && { category: input.category }),
      ...(input.dateTime !== undefined && { dateTime: new Date(input.dateTime) }),
      ...(input.ticketPrice !== undefined && { ticketPrice: input.ticketPrice }),
      ...(input.seatsAvailable !== undefined && { seatsAvailable: input.seatsAvailable }),
    };

    return this.eventRepository.update(id, updateData);
  }

  async deleteEvent(id: number) {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    await this.eventRepository.delete(id);
    return { message: 'Event deleted successfully' };
  }
}
