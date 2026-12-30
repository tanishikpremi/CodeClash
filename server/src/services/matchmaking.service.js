import { prisma } from '../config/db.js';
import { redis } from '../config/redis.js';

export const QUEUE_KEY = 'cc:queue';
export const QUEUED_USERS_KEY = 'cc:queued_users';
export const SPECIFIC_CATEGORIES = ['DEBUGGING', 'OUTPUT_PREDICTION', 'SQL'];
const VALID_QUEUE_CATEGORIES = new Set([...SPECIFIC_CATEGORIES, 'DSA', 'RANDOM']);

export function resolveMatchCategory(catA, catB) {
  // Keep DSA strictly isolated from RANDOM so players don't accidentally enter an untimed match.
  if (catA === 'DSA' || catB === 'DSA') {
    return catA === 'DSA' && catB === 'DSA' ? 'DSA' : null;
  }
  if (catA === 'RANDOM' && catB === 'RANDOM') {
    return SPECIFIC_CATEGORIES[Math.floor(Math.random() * SPECIFIC_CATEGORIES.length)];
  }
  if (catA === 'RANDOM') return catB;
  if (catB === 'RANDOM') return catA;
  return catA === catB ? catA : null;
}

export async function leaveQueue(userId) {
  if (!redis.isReady || !userId) return false;
  const raw = await redis.hGet(QUEUED_USERS_KEY, userId);
  if (!raw) return false;
  await redis.lRem(QUEUE_KEY, 0, raw);
  await redis.hDel(QUEUED_USERS_KEY, userId);
  return true;
}

export async function joinQueue({ userId, socketId, category }) {
  const cleanCategory = String(category || 'RANDOM').toUpperCase();
  if (!VALID_QUEUE_CATEGORIES.has(cleanCategory)) {
    const err = new Error('Invalid category');
    err.status = 400;
    throw err;
  }

  if (!redis.isReady) {
    const err = new Error('Matchmaking is temporarily unavailable (Redis disconnected)');
    err.status = 503;
    throw err;
  }

  const existing = await redis.hGet(QUEUED_USERS_KEY, userId);
  if (existing) {
    const err = new Error('You are already in the matchmaking queue');
    err.status = 409;
    throw err;
  }

  // FIFO scan through Redis list for the earliest compatible opponent.
  const entries = await redis.lRange(QUEUE_KEY, 0, -1);
  for (const rawEntry of entries) {
    let candidate;
    try {
      candidate = JSON.parse(rawEntry);
    } catch {
      await redis.lRem(QUEUE_KEY, 0, rawEntry);
      continue;
    }

    if (candidate.userId === userId) continue;

    const matchedCategory = resolveMatchCategory(cleanCategory, candidate.category);
    if (!matchedCategory) continue;

    // Atomic removal count prevents duplicate pairing under concurrent joins.
    const removed = await redis.lRem(QUEUE_KEY, 1, rawEntry);
    if (removed !== 1) continue;

    await redis.hDel(QUEUED_USERS_KEY, candidate.userId);

    const match = await prisma.match.create({
      data: {
        category: matchedCategory,
        status: 'LOBBY',
        players: {
          create: [{ userId: candidate.userId }, { userId }],
        },
      },
    });

    return {
      matched: true,
      matchId: match.id,
      category: matchedCategory,
      opponentUserId: candidate.userId,
      opponentSocketId: candidate.socketId,
    };
  }

  const entry = JSON.stringify({
    userId,
    socketId,
    category: cleanCategory,
    joinedAt: Date.now(),
  });

  await redis.rPush(QUEUE_KEY, entry);
  await redis.hSet(QUEUED_USERS_KEY, userId, entry);

  return {
    matched: false,
    category: cleanCategory,
  };
}
