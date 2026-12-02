require('dotenv').config();
require('express-async-errors');

const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');

const connectDB = require('./src/config/database');
const setupSocket = require('./src/socket/sockethandler');
const { isAllowedOrigin } = require('./src/config/cors');

const {
  notFound,
  errorHandler,
} = require('./src/middleware/errorHandler');

const authRoutes = require('./src/routes/authRoutes');
const interviewRoutes = require('./src/routes/interviewRoutes');
const chatRoutes = require('./src/routes/chatRoutes');
const questionRoutes = require('./src/routes/questionRoutes');
const submissionRoutes = require('./src/routes/submissionRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const resumeRoutes = require('./src/routes/resumeRoutes');
const quizRoutes = require('./src/routes/quizRoutes');
const reportRoutes = require('./src/routes/reportRoutes');
const integrityRoutes = require('./src/routes/integrityRoutes');

const app = express();
const server = http.createServer(app);

/* =========================================================
   PROXY
========================================================= */

app.set('trust proxy', 1);

/* =========================================================
   SECURITY
========================================================= */

app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);

/* =========================================================
   CORS
========================================================= */

app.use(
  cors({
    origin: (origin, callback) => {
      // Requests without Origin:
      // Postman, server-to-server, health checks, etc.
      if (!origin) {
        return callback(null, true);
      }

      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      console.warn(`CORS blocked origin: ${origin}`);

      return callback(new Error('Not allowed by CORS'));
    },

    credentials: true,

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
      'HEAD',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
    ],

    optionsSuccessStatus: 204,
  })
);

/* =========================================================
   BODY PARSERS
========================================================= */

app.use(morgan('dev'));

app.use(
  express.json({
    limit: '2mb',
  })
);

app.use(
  express.urlencoded({
    limit: '2mb',
    extended: true,
  })
);

/* =========================================================
   MONGO SANITIZATION
========================================================= */

app.use(mongoSanitize());

/* =========================================================
   RATE LIMITING
========================================================= */

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  // General API requests
  max: 300,

  standardHeaders: true,
  legacyHeaders: false,

  // Do not apply general API limiter to auth routes
  skip: (req) => {
    return req.originalUrl.startsWith('/api/auth');
  },

  message: {
    success: false,
    message:
      'Too many requests. Please try again later.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  // Authentication can require multiple requests
  max: 30,

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message:
      'Too many authentication attempts. Please try again later.',
  },
});

/*
 * General API rate limiter
 */
app.use('/api', apiLimiter);

/*
 * Authentication rate limiter
 */
app.use('/api/auth', authLimiter);

/* =========================================================
   SOCKET.IO
========================================================= */

setupSocket(server);

/* =========================================================
   ROOT HEALTH CHECK
========================================================= */

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'HireLens API is running',
    environment: process.env.NODE_ENV || 'development',
  });
});

app.head('/', (req, res) => {
  res.sendStatus(200);
});

/* =========================================================
   API HEALTH CHECK
========================================================= */

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

/* =========================================================
   API ROUTES
========================================================= */

app.use('/api/auth', authRoutes);

app.use('/api/interviews', interviewRoutes);

app.use('/api/chat', chatRoutes);

app.use('/api/questions', questionRoutes);

app.use('/api/submissions', submissionRoutes);

app.use('/api/dashboard', dashboardRoutes);

app.use('/api/admin/users', adminRoutes);

app.use('/api/resumes', resumeRoutes);

app.use('/api/quiz', quizRoutes);

app.use('/api/reports', reportRoutes);

app.use('/api/integrity', integrityRoutes);

/* =========================================================
   404 HANDLER
========================================================= */

app.use(notFound);

/* =========================================================
   GLOBAL ERROR HANDLER
========================================================= */

app.use(errorHandler);

/* =========================================================
   START SERVER
========================================================= */

const startServer = async () => {
  try {
    /* -----------------------------------------------
       Required environment variables
    ------------------------------------------------ */

    if (!process.env.JWT_SECRET) {
      throw new Error(
        'JWT_SECRET is required in environment variables'
      );
    }

    if (!process.env.MONGODB_URI) {
      throw new Error(
        'MONGODB_URI is required in environment variables'
      );
    }

    /* -----------------------------------------------
       Port
    ------------------------------------------------ */

    const port = Number(process.env.PORT || 5000);

    if (
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      throw new Error(
        'PORT must be an integer between 1 and 65535'
      );
    }

    /* -----------------------------------------------
       Database
    ------------------------------------------------ */

    await connectDB();

    /* -----------------------------------------------
       Start HTTP + Socket.IO server
    ------------------------------------------------ */

    server.listen(port, '0.0.0.0', () => {
      console.log('==========================================');
      console.log('HireLens Backend Started');
      console.log('==========================================');
      console.log(`Server Port: ${port}`);
      console.log(
        `Environment: ${process.env.NODE_ENV || 'development'}`
      );
      console.log(
        `Frontend: ${
          process.env.FRONTEND_URL ||
          'https://hire-lens-pi-lime.vercel.app'
        }`
      );
      console.log('Socket.IO: /socket.io/');
      console.log('==========================================');
    });
  } catch (error) {
    console.error(
      'Failed to start server:',
      error.message || error
    );

    process.exit(1);
  }
};

/* =========================================================
   RUN SERVER
========================================================= */

if (require.main === module) {
  startServer();
}

/* =========================================================
   EXPORT
========================================================= */

module.exports = app;