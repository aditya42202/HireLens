/* =========================================================
   CORS CONFIGURATION
========================================================= */

/*
 * Production frontend
 */
const DEFAULT_ORIGINS = [
  'https://hire-lens-pi-lime.vercel.app',

  // Local development
  'http://localhost:3000',
  'http://localhost:5173',
];

/* =========================================================
   NORMALIZE ORIGIN
========================================================= */

const normalizeOrigin = (origin) => {
  if (!origin || typeof origin !== 'string') {
    return '';
  }

  return origin.trim().replace(/\/+$/, '');
};

/* =========================================================
   GET ALLOWED ORIGINS
========================================================= */

const getAllowedOrigins = () => {
  /*
   * Render Environment Variable:
   *
   * ALLOWED_ORIGINS=
   * https://hire-lens-pi-lime.vercel.app,http://localhost:3000
   */

  if (process.env.ALLOWED_ORIGINS) {
    return process.env.ALLOWED_ORIGINS
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean);
  }

  /*
   * Alternative environment variable
   */
  if (process.env.FRONTEND_URL) {
    return [
      ...new Set([
        normalizeOrigin(process.env.FRONTEND_URL),
        ...DEFAULT_ORIGINS,
      ]),
    ];
  }

  /*
   * Fallback
   */
  return DEFAULT_ORIGINS;
};

/* =========================================================
   CHECK ALLOWED ORIGIN
========================================================= */

const isAllowedOrigin = (origin) => {
  /*
   * Requests without Origin:
   *
   * Postman
   * Server-to-server
   * Health checks
   */
  if (!origin) {
    return true;
  }

  const cleanOrigin = normalizeOrigin(origin);

  if (!cleanOrigin) {
    return false;
  }

  const allowedOrigins = getAllowedOrigins();

  /*
   * Exact match
   */
  if (allowedOrigins.includes(cleanOrigin)) {
    return true;
  }

  /*
   * Optional Vercel preview support
   */
  if (process.env.ALLOW_VERCEL_PREVIEWS === 'true') {
    try {
      const parsedOrigin = new URL(cleanOrigin);

      if (
        parsedOrigin.protocol === 'https:' &&
        parsedOrigin.hostname.endsWith('.vercel.app')
      ) {
        return true;
      }
    } catch (error) {
      return false;
    }
  }

  return false;
};

/* =========================================================
   EXPORT
========================================================= */

module.exports = {
  getAllowedOrigins,
  isAllowedOrigin,
};