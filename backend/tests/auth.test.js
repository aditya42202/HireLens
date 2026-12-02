const request = require('supertest');
const app = require('../server');
const { validateEmail, normalizeEmail } = require('../src/utils/helpers');

describe('Auth API', () => {
  test('returns health endpoint', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test.each([
    ['deployed frontend', 'https://hire-lens-pi-lime.vercel.app'],
    ['local React frontend', 'http://localhost:3000'],
    ['local dev frontend', 'http://localhost:5173'],
  ])('allows signup preflight from the %s', async (_label, origin) => {
    const response = await request(app)
      .options('/api/auth/signup')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(origin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-headers'])
      .toEqual(expect.stringMatching(/content-type/i));
    expect(response.headers['access-control-allow-headers'])
      .toEqual(expect.stringMatching(/authorization/i));
  });

  test('signup validation rejects short password', async () => {
    const response = await request(app)
      .post('/api/auth/signup')
      .set('Origin', 'https://hire-lens-pi-lime.vercel.app')
      .send({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'short',
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.headers['access-control-allow-origin'])
      .toBe('https://hire-lens-pi-lime.vercel.app');
  });

  test('login validation requires email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ password: 'ValidPassword123!' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test('candidate report route requires authentication', async () => {
    const response = await request(app).get('/api/reports/my-report');
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  test('normalizes valid gmail addresses consistently', () => {
    expect(validateEmail('candidate@gmail.com')).toBe(true);
    expect(normalizeEmail('  Candidate@GMAIL.com  ')).toBe('candidate@gmail.com');
  });
});
