import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { BookingStatus, Role } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/config/prisma';

describe('Bookings, Add-Seats & Cancellation (TDD)', () => {
  let adminToken: string;
  let user1Token: string;
  let user2Token: string;
  let user1Id: number;
  let user2Id: number;

  const futureDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d;
  };

  const pastDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d;
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('password123', 10);

    const admin = await prisma.user.create({
      data: { name: 'Admin', email: 'admin@test.com', passwordHash, role: Role.ADMIN },
    });
    const user1 = await prisma.user.create({
      data: { name: 'User One', email: 'user1@test.com', passwordHash, role: Role.USER },
    });
    const user2 = await prisma.user.create({
      data: { name: 'User Two', email: 'user2@test.com', passwordHash, role: Role.USER },
    });

    user1Id = user1.id;
    user2Id = user2.id;

    const secret = process.env.JWT_SECRET as string;
    adminToken = jwt.sign({ userId: admin.id, role: admin.role }, secret, { expiresIn: '1d' });
    user1Token = jwt.sign({ userId: user1.id, role: user1.role }, secret, { expiresIn: '1d' });
    user2Token = jwt.sign({ userId: user2.id, role: user2.role }, secret, { expiresIn: '1d' });
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('should book tickets, decrease seatsAvailable, and store totalPrice snapshot and CONFIRMED status', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-01',
          name: 'Coldplay Live',
          venue: 'Wembley',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 125.5,
          seatsAvailable: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(user1Id);
      expect(res.body.eventId).toBe(event.id);
      expect(res.body.tickets).toBe(3);
      expect(res.body.totalPrice).toBeCloseTo(376.5);
      expect(res.body.status).toBe(BookingStatus.CONFIRMED);
      expect(res.body.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('should reject 0, negative, decimal, or exceeding ticket counts (400) without changing seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-02',
          name: 'Validation Show',
          venue: 'Main Hall',
          category: 'theatre',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 5,
        },
      });

      for (const badTickets of [0, -1, 1.5, 6]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(5);
    });

    it('should reject booking a past event (400) without changing seatsAvailable', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BK-PAST',
          name: 'Yesterday Concert',
          venue: 'Old Stage',
          category: 'concert',
          dateTime: pastDate(1),
          ticketPrice: 40,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);

      const unchanged = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchanged?.seatsAvailable).toBe(20);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('should allow Admin to add seats, forbid non-admin (403), and reject invalid seat counts (400)', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEAT-01',
          name: 'Big Conference',
          venue: 'Expo Center',
          category: 'conference',
          dateTime: futureDate(14),
          ticketPrice: 99,
          seatsAvailable: 10,
        },
      });

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ seats: 50 });
      expect(forbiddenRes.status).toBe(403);

      for (const badSeats of [0, -10, 2.5]) {
        const badRes = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats });
        expect(badRes.status).toBe(400);
      }

      const okRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('should return only the logged-in user bookings with event details', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'ME-01',
          name: 'Symphony Night',
          venue: 'Opera House',
          category: 'concert',
          dateTime: futureDate(20),
          ticketPrice: 80,
          seatsAvailable: 50,
        },
      });

      await prisma.booking.create({
        data: {
          userId: user1Id,
          eventId: event.id,
          tickets: 2,
          totalPrice: 160,
          status: BookingStatus.CONFIRMED,
        },
      });

      await prisma.booking.create({
        data: {
          userId: user2Id,
          eventId: event.id,
          tickets: 4,
          totalPrice: 320,
          status: BookingStatus.CONFIRMED,
        },
      });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].userId).toBe(user1Id);
      expect(res.body[0].tickets).toBe(2);
      expect(res.body[0].event).toBeDefined();
      expect(res.body[0].event.name).toBe('Symphony Night');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('should allow owner to cancel before event start, restore seats, and prevent cancelling twice', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CAN-01',
          name: 'Comedy Special',
          venue: 'Laugh Factory',
          category: 'theatre',
          dateTime: futureDate(7),
          ticketPrice: 35,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 4 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.id;

      // Another user cannot cancel
      const otherUserCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);
      expect(otherUserCancel.status).toBe(403);

      // Owner cancels successfully
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe(BookingStatus.CANCELLED);

      const restoredEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(restoredEvent?.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(secondCancel.status).toBe(400);
    });

    it('should reject cancelling a booking after the event has already started (400)', async () => {
      const startedEvent = await prisma.event.create({
        data: {
          eventCode: 'CAN-PAST',
          name: 'Already Started Event',
          venue: 'Arena',
          category: 'sports',
          dateTime: pastDate(1),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: user1Id,
          eventId: startedEvent.id,
          tickets: 2,
          totalPrice: 100,
          status: BookingStatus.CONFIRMED,
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(400);

      const unchangedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(unchangedBooking?.status).toBe(BookingStatus.CONFIRMED);
    });
  });

  describe('Not Found & Invalid ID Edge Cases', () => {
    it('should return 404 for non-existent event/booking and 400 for invalid IDs', async () => {
      const missingEventBook = await request(app)
        .post('/api/events/999999/book')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });
      expect(missingEventBook.status).toBe(404);

      const missingEventSeats = await request(app)
        .post('/api/events/999999/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(missingEventSeats.status).toBe(404);

      const missingCancel = await request(app)
        .post('/api/bookings/999999/cancel')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(missingCancel.status).toBe(404);

      const badEventId = await request(app)
        .post('/api/events/abc/book')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });
      expect(badEventId.status).toBe(400);
    });
  });
});
