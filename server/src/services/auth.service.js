import bcrypt from 'bcryptjs';
import { prisma } from '../config/db.js';
import { VALID_AVATAR_IDS } from '../config/avatars.js';
import { signToken } from '../utils/jwt.js';

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function formatProfile(user, { includeEmail = false } = {}) {
  const stats = user.stats || {
    points: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    correctAnswers: 0,
  };

  const matchesPlayed = stats.wins + stats.losses + stats.draws;
  const winRate = matchesPlayed > 0 ? Math.round((stats.wins / matchesPlayed) * 100) : 0;
  const higherRanked = await prisma.playerStats.count({
    where: { points: { gt: stats.points } },
  });

  const profile = {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
    createdAt: user.createdAt,
    stats: {
      points: stats.points,
      matchesPlayed,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      correctAnswers: stats.correctAnswers,
      winRate,
      rank: higherRanked + 1,
    },
  };

  if (includeEmail) {
    profile.email = user.email;
  }

  return profile;
}

export async function registerUser({ username, email, password, displayName, avatar }) {
  const cleanUsername = String(username || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  const cleanDisplayName = String(displayName || cleanUsername).trim();
  const cleanAvatar = avatar && VALID_AVATAR_IDS.has(avatar) ? avatar : 'cyber-fox';

  if (!USERNAME_RE.test(cleanUsername)) {
    throw httpError(400, 'Username must be 3-20 characters (letters, numbers, underscores)');
  }
  if (!EMAIL_RE.test(cleanEmail)) {
    throw httpError(400, 'Please enter a valid email address');
  }
  if (cleanPassword.length < 6) {
    throw httpError(400, 'Password must be at least 6 characters');
  }
  if (cleanDisplayName.length < 2 || cleanDisplayName.length > 30) {
    throw httpError(400, 'Display name must be 2-30 characters');
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { username: { equals: cleanUsername, mode: 'insensitive' } },
        { email: cleanEmail },
      ],
    },
    select: { username: true, email: true },
  });

  if (existing) {
    if (existing.email === cleanEmail) {
      throw httpError(409, 'Email is already registered');
    }
    throw httpError(409, 'Username is already taken');
  }

  const passwordHash = await bcrypt.hash(cleanPassword, 10);

  const user = await prisma.user.create({
    data: {
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
      displayName: cleanDisplayName,
      avatar: cleanAvatar,
      stats: { create: {} },
    },
    include: { stats: true },
  });

  return {
    token: signToken(user.id),
    user: await formatProfile(user, { includeEmail: true }),
  };
}

export async function loginUser({ identifier, password }) {
  const cleanId = String(identifier || '').trim();
  const cleanPassword = String(password || '');

  if (!cleanId || !cleanPassword) {
    throw httpError(400, 'Username/email and password are required');
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: cleanId.toLowerCase() },
        { username: { equals: cleanId, mode: 'insensitive' } },
      ],
    },
    include: { stats: true },
  });

  if (!user) {
    throw httpError(401, 'Invalid credentials');
  }

  const valid = await bcrypt.compare(cleanPassword, user.passwordHash);
  if (!valid) {
    throw httpError(401, 'Invalid credentials');
  }

  return {
    token: signToken(user.id),
    user: await formatProfile(user, { includeEmail: true }),
  };
}

export async function getUserProfileById(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { stats: true },
  });
  if (!user) {
    throw httpError(404, 'User not found');
  }
  return formatProfile(user, { includeEmail: true });
}

export async function getPublicProfileByUsername(username, viewerUserId) {
  const user = await prisma.user.findFirst({
    where: { username: { equals: String(username || '').trim(), mode: 'insensitive' } },
    include: { stats: true },
  });
  if (!user) {
    throw httpError(404, 'Player not found');
  }
  return formatProfile(user, { includeEmail: user.id === viewerUserId });
}

export async function updateUserProfile(userId, { displayName, avatar }) {
  const data = {};

  if (displayName !== undefined) {
    const cleanName = String(displayName).trim();
    if (cleanName.length < 2 || cleanName.length > 30) {
      throw httpError(400, 'Display name must be 2-30 characters');
    }
    data.displayName = cleanName;
  }

  if (avatar !== undefined) {
    if (!VALID_AVATAR_IDS.has(avatar)) {
      throw httpError(400, 'Invalid avatar selection');
    }
    data.avatar = avatar;
  }

  if (Object.keys(data).length === 0) {
    throw httpError(400, 'No valid fields to update');
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    include: { stats: true },
  });

  return formatProfile(user, { includeEmail: true });
}
