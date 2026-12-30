import { prisma } from '../config/db.js';
import { joinQueue, leaveQueue } from '../services/matchmaking.service.js';

const LOBBY_READY_TIMEOUT_MS = 30 * 1000;
const lobbyReadyTimers = new Map();

export function clearLobbyReadyTimer(matchId) {
  const timer = lobbyReadyTimers.get(matchId);
  if (timer) {
    clearTimeout(timer);
    lobbyReadyTimers.delete(matchId);
  }
}

export function scheduleLobbyReadyTimeout(io, matchId) {
  clearLobbyReadyTimer(matchId);
  const timer = setTimeout(async () => {
    lobbyReadyTimers.delete(matchId);
    try {
      const updated = await prisma.match.updateMany({
        where: { id: matchId, status: 'LOBBY' },
        data: { status: 'CANCELLED' },
      });
      if (updated.count === 1) {
        io.to(`match:${matchId}`).emit('room:state', {
          matchId,
          status: 'CANCELLED',
          reason: 'ready_timeout',
          players: [],
        });
      }
    } catch {
      // Ignore transient timer DB errors.
    }
  }, LOBBY_READY_TIMEOUT_MS);
  lobbyReadyTimers.set(matchId, timer);
}

export function registerMatchmakingHandlers(io, socket) {
  socket.on('queue:join', async ({ category } = {}, cb) => {
    if (!socket.userId) {
      return cb?.({ ok: false, error: 'Authentication required' });
    }

    try {
      const result = await joinQueue({
        userId: socket.userId,
        socketId: socket.id,
        category,
      });

      if (result.matched) {
        scheduleLobbyReadyTimeout(io, result.matchId);
        const payload = {
          matchId: result.matchId,
          category: result.category,
        };
        socket.emit('match:found', payload);
        io.to(result.opponentSocketId).emit('match:found', payload);
        return cb?.({ ok: true, matched: true, ...payload });
      }

      socket.emit('queue:joined', { category: result.category });
      return cb?.({ ok: true, matched: false, category: result.category });
    } catch (err) {
      return cb?.({ ok: false, error: err.message || 'Could not join queue' });
    }
  });

  socket.on('queue:leave', async (cb) => {
    if (!socket.userId) {
      return cb?.({ ok: false, error: 'Authentication required' });
    }

    try {
      await leaveQueue(socket.userId);
      socket.emit('queue:left');
      return cb?.({ ok: true });
    } catch (err) {
      return cb?.({ ok: false, error: err.message || 'Could not leave queue' });
    }
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      leaveQueue(socket.userId).catch(() => {});
    }
  });
}
