const request = require('supertest');
const app = require('../server');
const { validateEmail, normalizeEmail } = require('../src/utils/helpers');

describe('Auth API', () => {
  test('returns health endpoint', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('allows signup preflight from the deployed frontend', async () => {
    const response = await request(app)
      .options('/api/auth/signup')
      .set('Origin', 'https://hire-lens-pi-lime.vercel.app')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin'])
      .toBe('https://hire-lens-pi-lime.vercel.app');
  });

  test('signup validation rejects short password', async () => {
    const response = await request(app)
      .post('/api/auth/signup')
      .send({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'short',
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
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
