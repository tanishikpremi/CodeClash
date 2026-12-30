import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyToken } from '../utils/jwt.js';
import { registerLobbyHandlers } from './lobby.socket.js';
import { registerMatchmakingHandlers } from './matchmaking.socket.js';

export function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  // Authenticate sockets that present a JWT; reject invalid tokens.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      const payload = verifyToken(token);
      socket.userId = payload.sub;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[socket] connected: ${socket.id}${socket.userId ? ` (user ${socket.userId})` : ''}`);

    socket.on('ping:check', (cb) => {
      if (typeof cb === 'function') {
        cb({ ok: true, authenticated: Boolean(socket.userId), timestamp: new Date().toISOString() });
      }
    });

    registerLobbyHandlers(io, socket);
    registerMatchmakingHandlers(io, socket);

    socket.on('disconnect', (reason) => {
      console.log(`[socket] disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}
