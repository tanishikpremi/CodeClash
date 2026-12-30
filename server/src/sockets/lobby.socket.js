import { prisma } from '../config/db.js';
import { getLobbyState, setPlayerReady } from '../services/invite.service.js';
import { clearLobbyReadyTimer } from './matchmaking.socket.js';
import {
  DISCONNECT_GRACE_MS,
  finalizeMatch,
  getGameState,
  submitAnswer,
} from '../services/game.service.js';

const matchTimers = new Map();
const disconnectTimers = new Map();
// Track active match rooms per socket so disconnect knows which active match to guard.
const socketActiveMatches = new Map();
const lastSubmitAt = new Map();
const SUBMIT_COOLDOWN_MS = 250;

function clearMatchTimer(matchId) {
  const timer = matchTimers.get(matchId);
  if (timer) {
    clearTimeout(timer);
    matchTimers.delete(matchId);
  }
}

function clearDisconnectTimersForMatch(matchId) {
  for (const [key, timer] of disconnectTimers.entries()) {
    if (key.startsWith(`${matchId}:`)) {
      clearTimeout(timer);
      disconnectTimers.delete(key);
    }
  }
}

function scheduleMatchEnd(io, matchId, endTime) {
  if (!endTime || matchTimers.has(matchId)) return;
  const delayMs = Math.max(0, new Date(endTime).getTime() - Date.now());
  const timer = setTimeout(async () => {
    matchTimers.delete(matchId);
    const result = await finalizeMatch(matchId).catch(() => null);
    if (result) {
      clearDisconnectTimersForMatch(matchId);
      io.to(`match:${matchId}`).emit('game:over', result);
      if (result.status === 'COMPLETED') {
        io.emit('leaderboard:updated', { matchId: result.matchId, timestamp: new Date().toISOString() });
      }
    }
  }, delayMs);
  matchTimers.set(matchId, timer);
}

function getConnectedUserIds(io, matchId) {
  const room = io.sockets.adapter.rooms.get(`match:${matchId}`);
  const ids = new Set();
  if (!room) return ids;
  for (const sid of room) {
    const s = io.sockets.sockets.get(sid);
    if (s?.userId) ids.add(s.userId);
  }
  return ids;
}

export function registerLobbyHandlers(io, socket) {
  socket.on('room:join', async ({ matchId } = {}, cb) => {
    if (!socket.userId) return cb?.({ ok: false, error: 'Authentication required' });
    if (!matchId) return cb?.({ ok: false, error: 'matchId is required' });

    try {
      const lobby = await getLobbyState(matchId, socket.userId);
      const room = `match:${matchId}`;
      await socket.join(room);

      if (lobby.status === 'ACTIVE') {
        socketActiveMatches.set(socket.id, matchId);
        scheduleMatchEnd(io, matchId, lobby.endTime);

        const discKey = `${matchId}:${socket.userId}`;
        if (disconnectTimers.has(discKey)) {
          clearTimeout(disconnectTimers.get(discKey));
          disconnectTimers.delete(discKey);
          io.to(room).emit('player:reconnected', { userId: socket.userId });
        }

        const gameState = await getGameState(matchId, socket.userId);
        socket.emit('room:state', gameState);
        return cb?.({ ok: true, state: gameState });
      }

      io.to(room).emit('room:state', lobby);
      return cb?.({ ok: true, state: lobby });
    } catch (err) {
      return cb?.({ ok: false, error: err.message || 'Unable to join room' });
    }
  });

  socket.on('player:ready', async ({ matchId, ready } = {}, cb) => {
    if (!socket.userId) return cb?.({ ok: false, error: 'Authentication required' });
    if (!matchId) return cb?.({ ok: false, error: 'matchId is required' });

    try {
      const { started, state } = await setPlayerReady(matchId, socket.userId, ready);
      const room = `match:${matchId}`;
      io.to(room).emit('room:state', state);

      if (started) {
        clearLobbyReadyTimer(matchId);
        scheduleMatchEnd(io, matchId, state.endTime);
        io.to(room).emit('game:start', {
          matchId: state.matchId,
          startTime: state.startTime,
          endTime: state.endTime,
        });
      }

      return cb?.({ ok: true, started, state });
    } catch (err) {
      return cb?.({ ok: false, error: err.message || 'Unable to update ready status' });
    }
  });

  socket.on('answer:submit', async ({ matchId, questionId, answer, language } = {}, cb) => {
    if (!socket.userId) return cb?.({ ok: false, error: 'Authentication required' });
    if (!matchId || !questionId) {
      return cb?.({ ok: false, error: 'matchId and questionId are required' });
    }

    const now = Date.now();
    if (now - (lastSubmitAt.get(socket.id) || 0) < SUBMIT_COOLDOWN_MS) {
      return cb?.({ ok: false, error: 'Too many submissions. Please wait a moment.' });
    }
    lastSubmitAt.set(socket.id, now);

    try {
      const { submission, progress, allDone } = await submitAnswer({
        matchId,
        userId: socket.userId,
        questionId,
        answer,
        language,
      });

      const room = `match:${matchId}`;
      socket.emit('answer:result', submission);
      io.to(room).emit('opponent:progress', progress);

      if (allDone) {
        clearMatchTimer(matchId);
        clearDisconnectTimersForMatch(matchId);
        const gameOver = await finalizeMatch(matchId);
        if (gameOver) {
          io.to(room).emit('game:over', gameOver);
          if (gameOver.status === 'COMPLETED') {
            io.emit('leaderboard:updated', { matchId: gameOver.matchId, timestamp: new Date().toISOString() });
          }
        }
      }

      return cb?.({ ok: true, submission, progress });
    } catch (err) {
      return cb?.({ ok: false, error: err.message || 'Could not submit answer' });
    }
  });

  socket.on('disconnect', async () => {
    lastSubmitAt.delete(socket.id);
    const matchId = socketActiveMatches.get(socket.id);
    socketActiveMatches.delete(socket.id);
    if (!matchId || !socket.userId) return;

    try {
      const match = await prisma.match.findUnique({
        where: { id: matchId },
        select: { status: true },
      });
      if (!match || match.status !== 'ACTIVE') return;

      const connectedIds = getConnectedUserIds(io, matchId);
      if (connectedIds.has(socket.userId)) return; // user still has another tab open

      const room = `match:${matchId}`;
      io.to(room).emit('player:disconnected', {
        userId: socket.userId,
        graceSeconds: DISCONNECT_GRACE_MS / 1000,
      });

      const discKey = `${matchId}:${socket.userId}`;
      if (disconnectTimers.has(discKey)) return;

      const timer = setTimeout(async () => {
        disconnectTimers.delete(discKey);
        const stillConnected = getConnectedUserIds(io, matchId);
        if (stillConnected.has(socket.userId)) return;

        clearMatchTimer(matchId);
        const cancelAll = stillConnected.size === 0;
        const result = await finalizeMatch(matchId, {
          forfeitUserId: cancelAll ? null : socket.userId,
          cancelAll,
        }).catch(() => null);

        if (result) {
          clearDisconnectTimersForMatch(matchId);
          io.to(room).emit('game:over', result);
          if (result.status === 'COMPLETED') {
            io.emit('leaderboard:updated', { matchId: result.matchId, timestamp: new Date().toISOString() });
          }
        }
      }, DISCONNECT_GRACE_MS);

      disconnectTimers.set(discKey, timer);
    } catch {
      // Ignore disconnect handling errors to avoid crashing the socket process.
    }
  });
}
