import request from 'supertest';
import app from '../src/app';

describe('Health Check Endpoint', () => {
  it('GET /api/health should return 200 and PostgreSQL status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      database: 'postgresql',
    });
  });
});
