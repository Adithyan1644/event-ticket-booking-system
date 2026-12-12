import { NextFunction, Request, Response } from 'express';
import { BookingService } from '../services/booking.service';
import { parsePositiveIntId } from '../utils/requestParams';
import { AddSeatsInput, BookTicketsInput } from '../validators/booking.validator';

const bookingService = new BookingService();

export class BookingController {
  async book(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = parsePositiveIntId(req.params.id, 'event');
      const { tickets } = req.body as BookTicketsInput;
      const booking = await bookingService.bookTickets(req.user!.userId, eventId, tickets);
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  }

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = parsePositiveIntId(req.params.id, 'event');
      const { seats } = req.body as AddSeatsInput;
      const event = await bookingService.addSeats(eventId, seats);
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  }

  async getMyBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getMyBookings(req.user!.userId);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookingId = parsePositiveIntId(req.params.id, 'booking');
      const cancelled = await bookingService.cancelBooking(req.user!.userId, bookingId);
      res.status(200).json(cancelled);
    } catch (err) {
      next(err);
    }
  }
}
