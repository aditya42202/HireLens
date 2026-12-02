import io from 'socket.io-client';

const runtimeEnv = typeof window !== 'undefined'
  ? { ...(process.env || {}), ...(window.__ENV__ || {}) }
  : { ...(process.env || {}) };
export const SOCKET_URL = runtimeEnv.REACT_APP_SOCKET_URL || runtimeEnv.SOCKET_URL || 'https://hirelens-bl6g.onrender.com';

let socket = null;

export const initializeSocket = (token) => {
  if (socket) return socket;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
  });

  socket.on('connect', () => {
    console.log('[SOCKET] Connected');
  });

  socket.on('disconnect', () => {
    console.log('[SOCKET] Disconnected');
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });

  return socket;
};

export const getSocket = () => {
  if (!socket) {
    const token = localStorage.getItem('token');
    if (token) {
      initializeSocket(token);
    }
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
