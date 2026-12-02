const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');

const Interview = require('../models/Interview');
const InterviewSession = require('../models/InterviewSession');

const {
  isAllowedOrigin,
} = require('../config/cors');

let ioInstance = null;

const emitInterviewEvent = (interviewId, event, payload = {}) => {
  if (!ioInstance || !interviewId) return false;
  ioInstance.to(`interview-${interviewId}`).emit(event, payload);
  return true;
};

const emitUserEvent = (userId, event, payload = {}) => {
  if (!ioInstance || !userId) return false;
  ioInstance.to(`user-${userId}`).emit(event, payload);
  return true;
};

/* =========================================================
   SETUP SOCKET.IO
========================================================= */

const setupSocket = (server) => {
  const io = socketIO(server, {
    /*
     * Socket.IO endpoint:
     *
     * https://hirelens-lq3c.onrender.com/socket.io/
     */
    path: '/socket.io/',

    cors: {
      origin: (origin, callback) => {
        /*
         * Allow requests without Origin
         */
        if (!origin) {
          return callback(null, true);
        }

        /*
         * Check frontend origin
         */
        if (isAllowedOrigin(origin)) {
          return callback(null, true);
        }

        console.warn(
          `Socket.IO CORS blocked origin: ${origin}`
        );

        return callback(
          new Error('Not allowed by Socket.IO CORS')
        );
      },

      methods: [
        'GET',
        'POST',
      ],

      credentials: true,
    },

    /*
     * Allow WebSocket and polling
     */
    transports: [
      'websocket',
      'polling',
    ],

    /*
     * Connection timeout
     */
    connectTimeout: 45000,

    /*
     * Ping configuration
     */
    pingTimeout: 60000,
    pingInterval: 25000,
  });
  ioInstance = io;

  /* =======================================================
     SOCKET AUTHENTICATION
  ======================================================= */

  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token;

      if (!token) {
        console.warn(
          'Socket connection rejected: No authentication token'
        );

        return next(
          new Error('Authentication error')
        );
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
      );

      if (
        decoded.type &&
        decoded.type !== 'access'
      ) {
        return next(
          new Error('Invalid token type')
        );
      }

      socket.userId = decoded.id;
      socket.userRole = decoded.role;

      next();
    } catch (error) {
      console.error(
        'Socket authentication failed:',
        error.message
      );

      next(
        new Error('Authentication error')
      );
    }
  });

  /* =======================================================
     ACTIVE ROOMS
  ======================================================= */

  const activeRooms = {};

  /* =======================================================
     CONNECTION
  ======================================================= */

  io.on('connection', (socket) => {
    socket.join(`user-${socket.userId}`);
    console.log(
      `Socket connected: ${socket.id}`
    );

    console.log(
      `User connected: ${socket.userId}`
    );

    /* =====================================================
       CHECK INTERVIEW
    ===================================================== */

    const isJoinedInterview = (
      interviewId
    ) => {
      return Boolean(
        interviewId &&
        socket.interviewId === String(interviewId)
      );
    };

    /* =====================================================
       CHECK PARTICIPANT
    ===================================================== */

    const findInterviewParticipant = (interviewId, participantId) => {
      if (!isJoinedInterview(interviewId)) return null;
      return activeRooms[interviewId]?.find((participant) =>
        participant.socketId === participantId || participant.userId === participantId
      ) || null;
    };

    /* =====================================================
       JOIN INTERVIEW
    ===================================================== */

    socket.on(
      'join-interview',
      async (data = {}, callback) => {
        try {
          const {
            interviewId,
          } = data;

          if (!interviewId) {
            if (callback) {
              callback({
                ok: false,
                message:
                  'Interview ID is required',
              });
            }

            return;
          }

          /* ---------------------------------------------
             Find interview
          --------------------------------------------- */

          const interview =
            await Interview
              .findById(interviewId)
              .select(
                'interviewer candidates status currentState'
              );

          if (!interview) {
            if (callback) {
              callback({
                ok: false,
                message:
                  'Interview not found',
              });
            }

            return;
          }

          /* ---------------------------------------------
             Check interviewer
          --------------------------------------------- */

          const isInterviewer =
            interview.interviewer?.toString() ===
              socket.userId ||
            socket.userRole === 'admin';

          /* ---------------------------------------------
             Check candidate
          --------------------------------------------- */

          const candidateEntry =
            interview.candidates?.find(
              (candidate) =>
                candidate.userId?.toString() ===
                  socket.userId &&
                candidate.status === 'accepted'
            );

          /* ---------------------------------------------
             Find latest session
          --------------------------------------------- */

          const session =
            candidateEntry
              ? await InterviewSession
                  .findOne({
                    interviewId,
                    candidateId:
                      socket.userId,
                  })
                  .sort({
                    createdAt: -1,
                  })
              : null;

          /* ---------------------------------------------
             Authorization
          --------------------------------------------- */

          const invalidCandidateSession =
            candidateEntry &&
            (
              !session ||
              !session.rejoinAllowed ||
              [
                'completed',
                'terminated',
              ].includes(session.status)
            );

          if (
            !isInterviewer &&
            !candidateEntry
          ) {
            if (callback) {
              callback({
                ok: false,
                message:
                  'Interview socket authorization failed',
              });
            }

            return;
          }

          if (invalidCandidateSession) {
            if (callback) {
              callback({
                ok: false,
                message:
                  'Interview session is not available',
              });
            }

            return;
          }

          /* ---------------------------------------------
             Join room
          --------------------------------------------- */

          const roomName =
            `interview-${interviewId}`;

          socket.join(roomName);

          socket.interviewId =
            String(interviewId);

          socket.sessionId =
            session?._id?.toString() || null;

          /* ---------------------------------------------
             Update session
          --------------------------------------------- */

          if (session) {
            session.connectionStatus =
              'RECONNECTED';

            session.lastHeartbeatAt =
              new Date();

            session.lastActiveAt =
              new Date();

            await session.save();
          }

          /* ---------------------------------------------
             Create active room
          --------------------------------------------- */

          if (!activeRooms[interviewId]) {
            activeRooms[interviewId] = [];
          }

          /* ---------------------------------------------
             Check existing user
          --------------------------------------------- */

          const existingUser =
            activeRooms[interviewId].find(
              (participant) =>
                participant.userId ===
                socket.userId
            );

          if (existingUser) {
            existingUser.socketId =
              socket.id;
          } else {
            activeRooms[interviewId].push({
              userId: socket.userId,
              socketId: socket.id,
            });
          }

          /* ---------------------------------------------
             Notify participants
          --------------------------------------------- */

          io.to(roomName).emit(
            'user-joined',
            {
              userId: socket.userId,

              participants:
                activeRooms[interviewId],
            }
          );

          io.to(roomName).emit('candidate_joined', {
            userId: socket.userId,
            role: socket.userRole,
            sessionId: socket.sessionId,
          });

          if (callback) {
            callback({
              ok: true,
            });
          }
        } catch (error) {
          console.error(
            'join-interview error:',
            error
          );

          if (callback) {
            callback({
              ok: false,
              message:
                'Failed to join interview',
            });
          }
        }
      }
    );

    /* =====================================================
       VIOLATION DETECTED
    ===================================================== */

    socket.on(
      'violation-detected',
      (payload = {}) => {
        try {
          if (
            !isJoinedInterview(
              payload.interviewId
            )
          ) {
            return;
          }

          io.to(
            `interview-${payload.interviewId}`
          ).emit(
            'integrity-violation',
            {
              candidateId:
                socket.userId,

              ...payload,

              timestamp:
                new Date().toISOString(),
            }
          );
        } catch (error) {
          console.error(
            'violation-detected error:',
            error
          );
        }
      }
    );

    /* =====================================================
       SESSION TERMINATED
    ===================================================== */

    socket.on(
      'session-terminated',
      (payload = {}) => {
        try {
          if (
            !isJoinedInterview(
              payload.interviewId
            )
          ) {
            return;
          }

          io.to(
            `interview-${payload.interviewId}`
          ).emit(
            'session-terminated',
            {
              candidateId:
                socket.userId,

              ...payload,

              timestamp:
                new Date().toISOString(),
            }
          );
        } catch (error) {
          console.error(
            'session-terminated error:',
            error
          );
        }
      }
    );

    /* =====================================================
       WEBRTC OFFER
    ===================================================== */

    socket.on(
      'offer',
      ({
        interviewId,
        to,
        offer,
      } = {}) => {
        const participant = findInterviewParticipant(interviewId, to);
        if (!participant) {
          return;
        }

        io.to(participant.socketId).emit(
          'offer',
          {
            from:
              socket.userId,

            offer,

            interviewId,
          }
        );
      }
    );

    /* =====================================================
       WEBRTC ANSWER
    ===================================================== */

    socket.on(
      'answer',
      ({
        interviewId,
        to,
        answer,
      } = {}) => {
        const participant = findInterviewParticipant(interviewId, to);
        if (!participant) {
          return;
        }

        io.to(participant.socketId).emit(
          'answer',
          {
            from:
              socket.userId,

            answer,

            interviewId,
          }
        );
      }
    );

    /* =====================================================
       ICE CANDIDATE
    ===================================================== */

    socket.on(
      'ice-candidate',
      ({
        interviewId,
        to,
        candidate,
      } = {}) => {
        const participant = findInterviewParticipant(interviewId, to);
        if (!participant) {
          return;
        }

        io.to(participant.socketId).emit(
          'ice-candidate',
          {
            from:
              socket.userId,

            candidate,

            interviewId,
          }
        );
      }
    );

    /* =====================================================
       CHAT MESSAGE
    ===================================================== */

    socket.on(
      'send-message',
      ({
        interviewId,
        message,
      } = {}) => {
        if (
          !isJoinedInterview(
            interviewId
          )
        ) {
          return;
        }

        if (
          typeof message !== 'string'
        ) {
          return;
        }

        if (message.length > 4000) {
          return;
        }

        io.to(
          `interview-${interviewId}`
        ).emit(
          'receive-message',
          {
            userId:
              socket.userId,

            message,

            timestamp:
              new Date(),
          }
        );
      }
    );

    /* =====================================================
       SCREEN SHARE START
    ===================================================== */

    socket.on(
      'screen-share-started',
      ({
        interviewId,
      } = {}) => {
        if (
          !isJoinedInterview(
            interviewId
          )
        ) {
          return;
        }

        io.to(
          `interview-${interviewId}`
        ).emit(
          'screen-share-started',
          {
            userId:
              socket.userId,
          }
        );
      }
    );

    /* =====================================================
       SCREEN SHARE STOP
    ===================================================== */

    socket.on(
      'screen-share-stopped',
      ({
        interviewId,
      } = {}) => {
        if (
          !isJoinedInterview(
            interviewId
          )
        ) {
          return;
        }

        io.to(
          `interview-${interviewId}`
        ).emit(
          'screen-share-stopped',
          {
            userId:
              socket.userId,
          }
        );
      }
    );

    /* =====================================================
       CODE UPDATE
    ===================================================== */

    socket.on(
      'code-update',
      ({
        interviewId,
        code,
      } = {}) => {
        if (
          !isJoinedInterview(
            interviewId
          )
        ) {
          return;
        }

        if (
          typeof code !== 'string'
        ) {
          return;
        }

        if (code.length > 100000) {
          return;
        }

        io.to(
          `interview-${interviewId}`
        ).emit(
          'code-update',
          {
            userId:
              socket.userId,

            code,
          }
        );
      }
    );

    /* =====================================================
       AUDIO TOGGLE
    ===================================================== */

    socket.on(
      'toggle-audio',
      ({
        interviewId,
        enabled,
      } = {}) => {
        if (
          !isJoinedInterview(
            interviewId
          )
        ) {
          return;
        }

        io.to(
          `interview-${interviewId}`
        ).emit(
          'audio-toggled',
          {
            userId:
              socket.userId,

            enabled,
          }
        );
      }
    );

    /* =====================================================
       VIDEO TOGGLE
    ===================================================== */

    socket.on(
      'toggle-video',
      ({
        interviewId,
        enabled,
      } = {}) => {
        if (
          !isJoinedInterview(
            interviewId
          )
        ) {
          return;
        }

        io.to(
          `interview-${interviewId}`
        ).emit(
          'video-toggled',
          {
            userId:
              socket.userId,

            enabled,
          }
        );
      }
    );

    /* =====================================================
       LEAVE INTERVIEW
    ===================================================== */

    socket.on(
      'leave-interview',
      ({
        interviewId,
      } = {}) => {
        if (!interviewId) {
          return;
        }

        const roomName =
          `interview-${interviewId}`;

        socket.leave(roomName);

        if (
          activeRooms[interviewId]
        ) {
          activeRooms[interviewId] =
            activeRooms[
              interviewId
            ].filter(
              (participant) =>
                participant.socketId !==
                socket.id
            );
        }

        io.to(roomName).emit(
          'user-left',
          {
            userId:
              socket.userId,

            participants:
              activeRooms[
                interviewId
              ] || [],
          }
        );

        /*
         * Clean empty room
         */
        if (
          activeRooms[interviewId] &&
          activeRooms[interviewId].length === 0
        ) {
          delete activeRooms[
            interviewId
          ];
        }
      }
    );

    /* =====================================================
       DISCONNECT
    ===================================================== */

    socket.on(
      'disconnect',
      (reason) => {
        console.log(
          `Socket disconnected: ${socket.id}`
        );

        console.log(
          `User disconnected: ${socket.userId}`
        );

        console.log(
          `Disconnect reason: ${reason}`
        );

        /* ---------------------------------------------
           Update session
        --------------------------------------------- */

        if (socket.sessionId) {
          InterviewSession
            .findByIdAndUpdate(
              socket.sessionId,
              {
                connectionStatus:
                  'DISCONNECTED',

                disconnectedAt:
                  new Date(),

                lastEventAt:
                  new Date(),
              }
            )
            .catch((error) => {
              console.error(
                'Session disconnect update error:',
                error.message
              );
            });

          /* -------------------------------------------
             Notify interview room
          ------------------------------------------- */

          if (socket.interviewId) {
            io.to(
              `interview-${socket.interviewId}`
            ).emit(
              'candidate-disconnected',
              {
                userId:
                  socket.userId,
              }
            );
          }
        }

        /* ---------------------------------------------
           Remove socket from active rooms
        --------------------------------------------- */

        Object.keys(
          activeRooms
        ).forEach(
          (interviewId) => {
            if (
              activeRooms[
                interviewId
              ]
            ) {
              activeRooms[
                interviewId
              ] =
                activeRooms[
                  interviewId
                ].filter(
                  (participant) =>
                    participant.socketId !==
                    socket.id
                );

              if (
                activeRooms[
                  interviewId
                ].length === 0
              ) {
                delete activeRooms[
                  interviewId
                ];
              }
            }
          }
        );
      }
    );
  });

  console.log(
    'Socket.IO initialized successfully'
  );

  return io;
};

module.exports = setupSocket;
module.exports.emitInterviewEvent = emitInterviewEvent;
module.exports.emitUserEvent = emitUserEvent;