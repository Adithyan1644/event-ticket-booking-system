import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import prisma from '../src/config/prisma';

describe('Authentication & JWT Protection (TDD)', () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user, hash password, omit passwordHash, and return 201', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe('alice@example.com');
      expect(res.body.user.name).toBe('Alice Johnson');
      expect(res.body.user.role).toBe('USER');
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();

      const dbUser = await prisma.user.findUnique({
        where: { email: 'alice@example.com' },
      });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.passwordHash).not.toBe('password123');
    });

    it('should reject duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'password123',
      });

      const duplicateRes = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'password456',
      });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body.error).toBeDefined();
    });

    it('should reject invalid registration payloads with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'secretPassword',
      });
    });

    it('should log in with valid credentials and return 200 + JWT containing userId and role', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'secretPassword',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe('bob@example.com');
      expect(res.body.user.passwordHash).toBeUndefined();

      const decoded = jwt.verify(
        res.body.token,
        process.env.JWT_SECRET as string
      ) as { userId: number; role: string };

      expect(decoded.userId).toBe(res.body.user.id);
      expect(decoded.role).toBe('USER');
    });

    it('should return 401 when logging in with wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'wrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });

    it('should return 401 when logging in with unknown email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secretPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('JWT Route Protection', () => {
    it('should return 401 when accessing GET /api/events without a JWT', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('should return 401 when accessing GET /api/events with an invalid JWT', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });
  });
});
