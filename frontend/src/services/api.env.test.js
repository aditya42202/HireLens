describe('frontend environment configuration', () => {
  const originalReactAppApiUrl = process.env.REACT_APP_API_URL;
  const originalReactAppSocketUrl = process.env.REACT_APP_SOCKET_URL;

  beforeEach(() => {
    jest.resetModules();
    window.__ENV__ = {
      API_URL: 'https://render.example.com/api',
      SOCKET_URL: 'https://render.example.com',
    };
  });

  afterEach(() => {
    if (originalReactAppApiUrl === undefined) {
      delete process.env.REACT_APP_API_URL;
    } else {
      process.env.REACT_APP_API_URL = originalReactAppApiUrl;
    }

    if (originalReactAppSocketUrl === undefined) {
      delete process.env.REACT_APP_SOCKET_URL;
    } else {
      process.env.REACT_APP_SOCKET_URL = originalReactAppSocketUrl;
    }

    delete window.__ENV__;
  });

  it('prefers REACT_APP_API_URL over injected window env values', () => {
    process.env.REACT_APP_API_URL = 'http://localhost:5001/api';

    const api = require('./api').default;

    expect(api.defaults.baseURL).toBe('http://localhost:5001/api');
  });

  it('prefers REACT_APP_SOCKET_URL over injected window env values', () => {
    process.env.REACT_APP_SOCKET_URL = 'http://localhost:3001';

    const { SOCKET_URL } = require('./socket');

    expect(SOCKET_URL).toBe('http://localhost:3001');
  });
});
