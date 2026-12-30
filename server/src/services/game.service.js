import { prisma } from '../config/db.js';
import { checkAnswer, sanitizeQuestion } from './question.service.js';

export const QUESTIONS_PER_MATCH = 5;
export const DSA_QUESTIONS_PER_MATCH = 1;
export const MATCH_DURATION_MS = Number(process.env.MATCH_DURATION_MS) || 5 * 60 * 1000;
export const WINNER_BONUS_POINTS = 50;
export const DISCONNECT_GRACE_MS = 30 * 1000;

export function isUntimedCategory(category) {
  return category === 'DSA';
}

export function getQuestionCountForCategory(category) {
  return isUntimedCategory(category) ? DSA_QUESTIONS_PER_MATCH : QUESTIONS_PER_MATCH;
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export function calculatePoints(isCorrect, timeTakenMs, matchDurationMs = MATCH_DURATION_MS, untimed = false) {
  if (!isCorrect) return 0;
  if (untimed) return 100;
  const clamped = Math.max(0, Math.min(timeTakenMs, matchDurationMs));
  const bonus = Math.round(20 * (1 - clamped / matchDurationMs));
  return 100 + bonus;
}

export function determineWinner(p1, p2) {
  if (p1.correctCount !== p2.correctCount) {
    return p1.correctCount > p2.correctCount ? p1.userId : p2.userId;
  }
  if (p1.totalTimeMs !== p2.totalTimeMs) {
    return p1.totalTimeMs < p2.totalTimeMs ? p1.userId : p2.userId;
  }
  return null;
}

export async function pickMatchQuestionIds(tx, category, count = getQuestionCountForCategory(category)) {
  const all = await tx.question.findMany({
    where: { category },
    select: { id: true },
  });

  if (all.length < count) {
    throw httpError(500, `Not enough ${category} questions seeded (need ${count})`);
  }

  // Fisher-Yates shuffle
  const ids = all.map((q) => q.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, count);
}

export async function getGameState(matchId, userId) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      players: {
        include: {
          user: { select: { id: true, username: true, displayName: true, avatar: true } },
        },
        orderBy: { id: 'asc' },
      },
      submissions: {
        select: {
          userId: true,
          questionId: true,
          attempt: true,
          language: true,
          isCorrect: true,
          points: true,
          timeTakenMs: true,
        },
        orderBy: { attempt: 'asc' },
      },
    },
  });

  if (!match) throw httpError(404, 'Match not found');
  const isParticipant = match.players.some((p) => p.userId === userId);
  if (!isParticipant) throw httpError(403, 'You are not a player in this match');

  const questionRows = match.questionIds.length
    ? await prisma.question.findMany({
        where: { id: { in: match.questionIds } },
      })
    : [];
  const questionMap = new Map(questionRows.map((q) => [q.id, q]));
  const questions = match.questionIds
    .map((id) => questionMap.get(id))
    .filter(Boolean)
    .map(sanitizeQuestion);

  const untimed = isUntimedCategory(match.category);
  const answeredQuestionSets = new Map();
  const attemptCounts = new Map();
  const mySubmissions = {};

  for (const sub of match.submissions) {
    attemptCounts.set(sub.userId, (attemptCounts.get(sub.userId) || 0) + 1);
    if (!answeredQuestionSets.has(sub.userId)) answeredQuestionSets.set(sub.userId, new Set());
    answeredQuestionSets.get(sub.userId).add(sub.questionId);

    if (sub.userId === userId) {
      mySubmissions[sub.questionId] = {
        isCorrect: sub.isCorrect,
        points: sub.points,
        timeTakenMs: sub.timeTakenMs,
        attempt: sub.attempt,
        language: sub.language,
      };
    }
  }

  return {
    matchId: match.id,
    category: match.category,
    untimed,
    status: match.status,
    startTime: match.startTime,
    endTime: match.endTime,
    winnerId: match.winnerId,
    totalQuestions: match.questionIds.length || getQuestionCountForCategory(match.category),
    questions,
    mySubmissions,
    players: match.players.map((p) => ({
      id: p.user.id,
      username: p.user.username,
      displayName: p.user.displayName,
      avatar: p.user.avatar,
      score: p.score,
      correctCount: p.correctCount,
      totalTimeMs: p.totalTimeMs,
      answeredCount: answeredQuestionSets.get(p.user.id)?.size || 0,
      attemptsCount: attemptCounts.get(p.user.id) || 0,
      result: p.result,
      bonusPoints: p.result === 'WIN' ? WINNER_BONUS_POINTS : 0,
      totalEarned: p.score + (p.result === 'WIN' ? WINNER_BONUS_POINTS : 0),
    })),
  };
}

export async function submitAnswer({ matchId, userId, questionId, answer, language }) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { players: true },
  });

  if (!match) throw httpError(404, 'Match not found');
  if (match.status !== 'ACTIVE') throw httpError(409, 'Match is not active');

  const untimed = isUntimedCategory(match.category);
  const now = Date.now();
  if (!untimed && match.endTime && now > match.endTime.getTime()) {
    throw httpError(409, 'Match time has expired');
  }

  const membership = match.players.find((p) => p.userId === userId);
  if (!membership) throw httpError(403, 'You are not a player in this match');
  if (!match.questionIds.includes(questionId)) {
    throw httpError(400, 'Question does not belong to this match');
  }

  const priorAttempts = await prisma.submission.count({
    where: { matchId, userId, questionId },
  });

  if (!untimed && priorAttempts > 0) {
    throw httpError(409, 'You already submitted an answer for this question');
  }

  const question = await prisma.question.findUnique({ where: { id: questionId } });
  if (!question) throw httpError(404, 'Question not found');

  const check = await checkAnswer(question, answer, { language });
  const startMs = match.startTime ? match.startTime.getTime() : now;
  const endMs = match.endTime ? match.endTime.getTime() : startMs + MATCH_DURATION_MS;
  const durationMs = Math.max(1000, endMs - startMs);
  const timeTakenMs = untimed ? Math.max(0, now - startMs) : Math.max(0, Math.min(now - startMs, durationMs));
  const points = calculatePoints(check.correct, timeTakenMs, durationMs, untimed);
  const attempt = priorAttempts + 1;

  const result = await prisma.$transaction(async (tx) => {
    const sub = await tx.submission.create({
      data: {
        matchId,
        userId,
        questionId,
        answer: String(answer ?? ''),
        language: untimed ? String(language || 'javascript').toLowerCase() : null,
        attempt,
        isCorrect: check.correct,
        points,
        timeTakenMs,
      },
    });

    const updatedPlayer = await tx.matchPlayer.update({
      where: { matchId_userId: { matchId, userId } },
      data: {
        score: { increment: points },
        correctCount: check.correct ? { increment: 1 } : undefined,
        totalTimeMs: check.correct ? { increment: timeTakenMs } : undefined,
      },
    });

    const playerAttempts = await tx.submission.count({ where: { matchId, userId } });
    const distinctAnswered = await tx.submission.findMany({
      where: { matchId },
      select: { userId: true, questionId: true },
      distinct: ['userId', 'questionId'],
    });
    const myDistinct = distinctAnswered.filter((s) => s.userId === userId).length;
    const expectedTotal = match.questionIds.length * match.players.length;

    const endNow = untimed ? check.correct : distinctAnswered.length >= expectedTotal;

    return {
      submission: {
        questionId: sub.questionId,
        isCorrect: sub.isCorrect,
        points: sub.points,
        timeTakenMs: sub.timeTakenMs,
        attempt: sub.attempt,
        canRetry: untimed && !sub.isCorrect,
        message: check.message,
      },
      progress: {
        userId,
        score: updatedPlayer.score,
        correctCount: updatedPlayer.correctCount,
        answeredCount: myDistinct,
        attemptsCount: playerAttempts,
      },
      allDone: endNow,
    };
  });

  return result;
}

export async function finalizeMatch(matchId, { forfeitUserId = null, cancelAll = false } = {}) {
  return prisma.$transaction(async (tx) => {
    const nextStatus = cancelAll ? 'CANCELLED' : 'COMPLETED';
    // Atomic status transition guarantees stats and points update strictly once per match.
    const claimed = await tx.match.updateMany({
      where: { id: matchId, status: 'ACTIVE' },
      data: { status: nextStatus },
    });

    if (claimed.count !== 1) {
      return null;
    }

    const match = await tx.match.findUnique({
      where: { id: matchId },
      include: {
        players: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: { id: 'asc' },
        },
        submissions: {
          select: { userId: true },
        },
      },
    });

    const attemptMap = new Map();
    for (const s of match.submissions) {
      attemptMap.set(s.userId, (attemptMap.get(s.userId) || 0) + 1);
    }

    if (cancelAll || match.players.length < 2) {
      return {
        matchId,
        status: 'CANCELLED',
        winnerId: null,
        reason: 'both_disconnected',
        players: match.players.map((p) => ({
          id: p.user.id,
          username: p.user.username,
          displayName: p.user.displayName,
          avatar: p.user.avatar,
          score: p.score,
          correctCount: p.correctCount,
          totalTimeMs: p.totalTimeMs,
          attemptsCount: attemptMap.get(p.user.id) || 0,
          result: null,
          bonusPoints: 0,
          totalEarned: 0,
        })),
      };
    }

    const [p1, p2] = match.players;
    let winnerId = null;
    let reason = isUntimedCategory(match.category) ? 'first_solved' : 'completed';

    if (forfeitUserId) {
      winnerId = p1.userId === forfeitUserId ? p2.userId : p1.userId;
      reason = 'forfeit';
    } else {
      winnerId = determineWinner(p1, p2);
    }

    await tx.match.update({
      where: { id: matchId },
      data: { winnerId },
    });

    const formattedPlayers = [];
    for (const p of match.players) {
      let playerResult = 'DRAW';
      if (winnerId !== null) {
        playerResult = p.userId === winnerId ? 'WIN' : 'LOSS';
      }
      const bonusPoints = playerResult === 'WIN' ? WINNER_BONUS_POINTS : 0;
      const totalEarned = p.score + bonusPoints;

      await tx.matchPlayer.update({
        where: { id: p.id },
        data: { result: playerResult },
      });

      await tx.playerStats.upsert({
        where: { userId: p.userId },
        create: {
          userId: p.userId,
          points: totalEarned,
          wins: playerResult === 'WIN' ? 1 : 0,
          losses: playerResult === 'LOSS' ? 1 : 0,
          draws: playerResult === 'DRAW' ? 1 : 0,
          correctAnswers: p.correctCount,
        },
        update: {
          points: { increment: totalEarned },
          wins: playerResult === 'WIN' ? { increment: 1 } : undefined,
          losses: playerResult === 'LOSS' ? { increment: 1 } : undefined,
          draws: playerResult === 'DRAW' ? { increment: 1 } : undefined,
          correctAnswers: { increment: p.correctCount },
        },
      });

      if (p.score > 0) {
        await tx.pointTransaction.create({
          data: {
            userId: p.userId,
            matchId,
            amount: p.score,
            reason: 'MATCH_SCORE',
          },
        });
      }
      if (bonusPoints > 0) {
        await tx.pointTransaction.create({
          data: {
            userId: p.userId,
            matchId,
            amount: bonusPoints,
            reason: 'MATCH_WIN_BONUS',
          },
        });
      }

      formattedPlayers.push({
        id: p.user.id,
        username: p.user.username,
        displayName: p.user.displayName,
        avatar: p.user.avatar,
        score: p.score,
        correctCount: p.correctCount,
        totalTimeMs: p.totalTimeMs,
        attemptsCount: attemptMap.get(p.user.id) || 0,
        result: playerResult,
        bonusPoints,
        totalEarned,
      });
    }

    return {
      matchId,
      status: 'COMPLETED',
      winnerId,
      reason,
      players: formattedPlayers,
    };
  });
}
