import crypto from 'crypto';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import {
  MATCH_DURATION_MS,
  getQuestionCountForCategory,
  isUntimedCategory,
  pickMatchQuestionIds,
} from './game.service.js';

const VALID_CATEGORIES = new Set(['DEBUGGING', 'OUTPUT_PREDICTION', 'SQL', 'DSA']);
const INVITE_TTL_MS = 15 * 60 * 1000;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function formatInvite(invite, viewerUserId) {
  return {
    id: invite.id,
    token: invite.token,
    category: invite.category,
    status: invite.status,
    expiresAt: invite.expiresAt,
    matchId: invite.matchId,
    inviteUrl: `${env.clientUrl}/invite/${invite.token}`,
    isHost: invite.hostId === viewerUserId,
    host: {
      id: invite.host.id,
      username: invite.host.username,
      displayName: invite.host.displayName,
      avatar: invite.host.avatar,
    },
  };
}

export async function createInvite(hostId, category) {
  const cleanCategory = String(category || '').toUpperCase();
  if (!VALID_CATEGORIES.has(cleanCategory)) {
    throw httpError(400, 'Please pick a valid category (DEBUGGING, OUTPUT_PREDICTION, or SQL)');
  }

  const token = crypto.randomBytes(24).toString('base64url');
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

  const invite = await prisma.friendInvitation.create({
    data: {
      token,
      hostId,
      category: cleanCategory,
      expiresAt,
    },
    include: {
      host: { select: { id: true, username: true, displayName: true, avatar: true } },
    },
  });

  return formatInvite(invite, hostId);
}

export async function getInviteByToken(token, viewerUserId) {
  const invite = await prisma.friendInvitation.findUnique({
    where: { token },
    include: {
      host: { select: { id: true, username: true, displayName: true, avatar: true } },
    },
  });

  if (!invite) {
    throw httpError(404, 'Invitation not found');
  }

  if (invite.status === 'PENDING' && invite.expiresAt <= new Date()) {
    const expired = await prisma.friendInvitation.update({
      where: { id: invite.id },
      data: { status: 'EXPIRED' },
      include: {
        host: { select: { id: true, username: true, displayName: true, avatar: true } },
      },
    });
    return formatInvite(expired, viewerUserId);
  }

  return formatInvite(invite, viewerUserId);
}

export async function acceptInvite(token, userId) {
  return prisma.$transaction(async (tx) => {
    const invite = await tx.friendInvitation.findUnique({
      where: { token },
    });

    if (!invite) throw httpError(404, 'Invitation not found');
    if (invite.hostId === userId) throw httpError(400, 'You cannot accept your own invitation');
    if (invite.status !== 'PENDING') {
      throw httpError(409, `This invitation is already ${invite.status.toLowerCase()}`);
    }
    if (invite.expiresAt <= new Date()) {
      await tx.friendInvitation.update({ where: { id: invite.id }, data: { status: 'EXPIRED' } });
      throw httpError(410, 'This invitation has expired');
    }

    const match = await tx.match.create({
      data: {
        category: invite.category,
        status: 'LOBBY',
        players: {
          create: [{ userId: invite.hostId }, { userId }],
        },
      },
    });

    // Conditional update guarantees a single invite link can only be accepted once.
    const updated = await tx.friendInvitation.updateMany({
      where: { id: invite.id, status: 'PENDING' },
      data: { status: 'ACCEPTED', matchId: match.id },
    });

    if (updated.count !== 1) {
      throw httpError(409, 'This invitation has already been used');
    }

    return { matchId: match.id };
  });
}

export async function declineInvite(token, userId) {
  const invite = await prisma.friendInvitation.findUnique({ where: { token } });
  if (!invite) throw httpError(404, 'Invitation not found');
  if (invite.hostId === userId) throw httpError(400, 'Host cannot decline their own invite; cancel it instead');
  if (invite.status !== 'PENDING') {
    throw httpError(409, `This invitation is already ${invite.status.toLowerCase()}`);
  }

  const updated = await prisma.friendInvitation.update({
    where: { id: invite.id },
    data: { status: 'DECLINED' },
    include: {
      host: { select: { id: true, username: true, displayName: true, avatar: true } },
    },
  });

  return formatInvite(updated, userId);
}

export async function cancelInvite(token, hostId) {
  return prisma.$transaction(async (tx) => {
    const invite = await tx.friendInvitation.findUnique({
      where: { token },
      include: { match: true },
    });

    if (!invite) throw httpError(404, 'Invitation not found');
    if (invite.hostId !== hostId) throw httpError(403, 'Only the host can cancel this invitation');

    if (invite.match && invite.match.status !== 'LOBBY') {
      throw httpError(409, 'Match has already started and cannot be cancelled here');
    }

    if (invite.match && invite.match.status === 'LOBBY') {
      await tx.match.update({ where: { id: invite.match.id }, data: { status: 'CANCELLED' } });
    }

    const updated = await tx.friendInvitation.update({
      where: { id: invite.id },
      data: { status: 'CANCELLED' },
      include: {
        host: { select: { id: true, username: true, displayName: true, avatar: true } },
      },
    });

    return formatInvite(updated, hostId);
  });
}

export async function getLobbyState(matchId, userId) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      players: {
        include: {
          user: { select: { id: true, username: true, displayName: true, avatar: true } },
        },
        orderBy: { id: 'asc' },
      },
      invitation: { select: { token: true, hostId: true } },
    },
  });

  if (!match) {
    throw httpError(404, 'Match lobby not found');
  }

  const isParticipant = match.players.some((p) => p.userId === userId);
  if (!isParticipant) {
    throw httpError(403, 'You are not a player in this match');
  }

  return {
    matchId: match.id,
    category: match.category,
    status: match.status,
    startTime: match.startTime,
    endTime: match.endTime,
    inviteToken: match.invitation?.token || null,
    isHost: match.invitation?.hostId === userId,
    players: match.players.map((p) => ({
      id: p.user.id,
      username: p.user.username,
      displayName: p.user.displayName,
      avatar: p.user.avatar,
      ready: p.ready,
    })),
  };
}

export async function setPlayerReady(matchId, userId, ready) {
  return prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({
      where: { id: matchId },
      include: {
        players: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!match) throw httpError(404, 'Match lobby not found');
    const membership = match.players.find((p) => p.userId === userId);
    if (!membership) throw httpError(403, 'You are not a player in this match');
    if (match.status !== 'LOBBY') throw httpError(409, 'Match is no longer in the lobby');

    await tx.matchPlayer.update({
      where: { matchId_userId: { matchId, userId } },
      data: { ready: Boolean(ready) },
    });

    const refreshed = await tx.match.findUnique({
      where: { id: matchId },
      include: {
        players: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: { id: 'asc' },
        },
      },
    });

    const allReady = refreshed.players.length === 2 && refreshed.players.every((p) => p.ready);
    let started = false;
    let finalMatch = refreshed;

    if (allReady) {
      const startTime = new Date();
      const endTime = isUntimedCategory(refreshed.category)
        ? null
        : new Date(startTime.getTime() + MATCH_DURATION_MS);
      const questionIds = await pickMatchQuestionIds(
        tx,
        refreshed.category,
        getQuestionCountForCategory(refreshed.category),
      );
      finalMatch = await tx.match.update({
        where: { id: matchId },
        data: { status: 'ACTIVE', startTime, endTime, questionIds },
        include: {
          players: {
            include: {
              user: { select: { id: true, username: true, displayName: true, avatar: true } },
            },
            orderBy: { id: 'asc' },
          },
        },
      });
      started = true;
    }

    return {
      started,
      state: {
        matchId: finalMatch.id,
        category: finalMatch.category,
        status: finalMatch.status,
        startTime: finalMatch.startTime,
        endTime: finalMatch.endTime,
        players: finalMatch.players.map((p) => ({
          id: p.user.id,
          username: p.user.username,
          displayName: p.user.displayName,
          avatar: p.user.avatar,
          ready: p.ready,
        })),
      },
    };
  });
}
