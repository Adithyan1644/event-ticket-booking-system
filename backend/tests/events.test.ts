import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/config/prisma';

describe('Events Endpoints (TDD)', () => {
  let adminToken: string;
  let userToken: string;

  const futureDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString();
  };

  const pastDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString();
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('password123', 10);

    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash,
        role: Role.ADMIN,
      },
    });

    const regularUser = await prisma.user.create({
      data: {
        name: 'Regular User',
        email: 'user@example.com',
        passwordHash,
        role: Role.USER,
      },
    });

    const secret = process.env.JWT_SECRET as string;
    adminToken = jwt.sign({ userId: admin.id, role: admin.role }, secret, { expiresIn: '1d' });
    userToken = jwt.sign({ userId: regularUser.id, role: regularUser.role }, secret, { expiresIn: '1d' });
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('should allow Admin to create an event and return 201', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-2027-01',
          name: 'Rock Night Live',
          venue: 'Grand Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 75,
          seatsAvailable: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.eventCode).toBe('CON-2027-01');
      expect(res.body.name).toBe('Rock Night Live');
      expect(res.body.seatsAvailable).toBe(200);
    });

    it('should forbid non-admin users from creating an event (403)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-2027-02',
          name: 'Unauthorized Event',
          venue: 'Small Hall',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 50,
        });

      expect(res.status).toBe(403);
    });

    it('should reject creating an event with a duplicate eventCode (409)', async () => {
      const payload = {
        eventCode: 'DUP-100',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureDate(15),
        ticketPrice: 120,
        seatsAvailable: 300,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Different Name Same Code' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toBeDefined();
    });
  });

  describe('GET /api/events', () => {
    it('should return only upcoming events and exclude past events', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-01',
            name: 'Old Concert',
            venue: 'Old Hall',
            category: 'concert',
            dateTime: new Date(pastDate(3)),
            ticketPrice: 40,
            seatsAvailable: 100,
          },
          {
            eventCode: 'UP-01',
            name: 'Future Concert',
            venue: 'New Arena',
            category: 'concert',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 60,
            seatsAvailable: 100,
          },
          {
            eventCode: 'UP-02',
            name: 'Future Sports Match',
            venue: 'City Stadium',
            category: 'sports',
            dateTime: new Date(futureDate(10)),
            ticketPrice: 90,
            seatsAvailable: 500,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['UP-01', 'UP-02']);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'S-1',
            name: 'Jazz Evening',
            venue: 'Blue Note Club',
            category: 'concert',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 45,
            seatsAvailable: 80,
          },
          {
            eventCode: 'S-2',
            name: 'TypeScript Conf',
            venue: 'Tech Hub',
            category: 'conference',
            dateTime: new Date(futureDate(15)),
            ticketPrice: 150,
            seatsAvailable: 200,
          },
          {
            eventCode: 'S-3',
            name: 'Championship Finals',
            venue: 'National Stadium',
            category: 'sports',
            dateTime: new Date(futureDate(25)),
            ticketPrice: 95,
            seatsAvailable: 1000,
          },
        ],
      });
    });

    it('should filter by name and venue (case-insensitive)', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('S-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byVenue.status).toBe(200);
      expect(byVenue.body).toHaveLength(1);
      expect(byVenue.body[0].eventCode).toBe('S-3');
    });

    it('should filter by category and price range', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('S-2');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byPrice.status).toBe(200);
      expect(byPrice.body).toHaveLength(1);
      expect(byPrice.body[0].eventCode).toBe('S-3');
    });

    it('should filter by date range', async () => {
      const startDate = futureDate(10);
      const endDate = futureDate(20);

      const byDate = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(byDate.status).toBe(200);
      expect(byDate.body).toHaveLength(1);
      expect(byDate.body[0].eventCode).toBe('S-2');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('should allow Admin to update an event, but reject duplicate eventCode of another event (409)', async () => {
      const event1 = await prisma.event.create({
        data: {
          eventCode: 'EV-1',
          name: 'First Event',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: new Date(futureDate(7)),
          ticketPrice: 55,
          seatsAvailable: 120,
        },
      });

      await prisma.event.create({
        data: {
          eventCode: 'EV-2',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'theatre',
          dateTime: new Date(futureDate(8)),
          ticketPrice: 65,
          seatsAvailable: 120,
        },
      });

      const updateOk = await request(app)
        .put(`/api/events/${event1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated First Event', ticketPrice: 70 });

      expect(updateOk.status).toBe(200);
      expect(updateOk.body.name).toBe('Updated First Event');
      expect(updateOk.body.ticketPrice).toBe(70);

      const updateConflict = await request(app)
        .put(`/api/events/${event1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EV-2' });

      expect(updateConflict.status).toBe(409);
    });

    it('should forbid non-admin users from updating an event (403)', async () => {
      const event1 = await prisma.event.create({
        data: {
          eventCode: 'EV-3',
          name: 'Third Event',
          venue: 'Hall C',
          category: 'concert',
          dateTime: new Date(futureDate(7)),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
      });

      const res = await request(app)
        .put(`/api/events/${event1.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Name' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('should allow Admin to delete an event and forbid non-admin (403)', async () => {
      const event1 = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'Delete Me',
          venue: 'Arena',
          category: 'sports',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 30,
          seatsAvailable: 50,
        },
      });

      const forbiddenRes = await request(app)
        .delete(`/api/events/${event1.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbiddenRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete(`/api/events/${event1.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.status).toBe(200);

      const found = await prisma.event.findUnique({ where: { id: event1.id } });
      expect(found).toBeNull();
    });
  });

  describe('Edge Cases & Validation', () => {
    it('should return 404 when updating or deleting a non-existent event and 400 on invalid ID/query params', async () => {
      const notFoundPut = await request(app)
        .put('/api/events/999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost Event' });
      expect(notFoundPut.status).toBe(404);

      const notFoundDelete = await request(app)
        .delete('/api/events/999999')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notFoundDelete.status).toBe(404);

      const badId = await request(app)
        .delete('/api/events/not-a-number')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(badId.status).toBe(400);

      const badQuery = await request(app)
        .get('/api/events/search?minPrice=-5')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badQuery.status).toBe(400);

      const invertedPrice = await request(app)
        .get('/api/events/search?minPrice=200&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);
      expect(invertedPrice.status).toBe(400);

      const invertedDates = await request(app)
        .get('/api/events/search?startDate=2027-05-10&endDate=2027-05-01')
        .set('Authorization', `Bearer ${userToken}`);
      expect(invertedDates.status).toBe(400);

      const unknownRoute = await request(app)
        .get('/api/does-not-exist')
        .set('Authorization', `Bearer ${userToken}`);
      expect(unknownRoute.status).toBe(404);
    });
  });
});
