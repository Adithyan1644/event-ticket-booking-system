import { BookingStatus } from '@prisma/client';
import prisma from '../config/prisma';
import { BookingRepository } from '../repositories/booking.repository';
import { AppError } from '../utils/AppError';

export class BookingService {
  private bookingRepository: BookingRepository;

  constructor(bookingRepository = new BookingRepository()) {
    this.bookingRepository = bookingRepository;
  }

  async bookTickets(userId: number, eventId: number, tickets: number) {
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (event.dateTime <= new Date()) {
        throw new AppError('Cannot book tickets for a past or already started event', 400);
      }

      // Atomic conditional decrement prevents overbooking under concurrent requests
      const seatUpdate = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (seatUpdate.count === 0) {
        throw new AppError(
          `Only ${event.seatsAvailable} seat(s) available for this event`,
          400
        );
      }

      const totalPrice = event.ticketPrice * tickets;

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
        include: { event: true },
      });
    });
  }

  async addSeats(eventId: number, seats: number) {
    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    return prisma.event.update({
      where: { id: eventId },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  }

  async getMyBookings(userId: number) {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(userId: number, bookingId: number) {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw new AppError('You are not authorized to cancel this booking', 403);
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new AppError('Booking is already cancelled', 400);
      }

      if (booking.event.dateTime <= new Date()) {
        throw new AppError('Cannot cancel booking after the event has started', 400);
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED },
        include: { event: true },
      });
    });
  }
}
