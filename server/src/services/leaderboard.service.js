import { prisma } from '../config/db.js';

export async function getGlobalLeaderboard(limit = 50) {
  const take = Math.max(1, Math.min(Number(limit) || 50, 100));

  const rows = await prisma.playerStats.findMany({
    take,
    orderBy: [{ points: 'desc' }, { wins: 'desc' }, { user: { username: 'asc' } }],
    include: {
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatar: true,
        },
      },
    },
  });

  let lastPoints = null;
  let lastRank = 0;

  return rows.map((row, idx) => {
    const rank = row.points === lastPoints ? lastRank : idx + 1;
    lastPoints = row.points;
    lastRank = rank;

    const matchesPlayed = row.wins + row.losses + row.draws;
    const winRate = matchesPlayed > 0 ? Math.round((row.wins / matchesPlayed) * 100) : 0;

    return {
      rank,
      userId: row.user.id,
      username: row.user.username,
      displayName: row.user.displayName,
      avatar: row.user.avatar,
      points: row.points,
      matchesPlayed,
      wins: row.wins,
      losses: row.losses,
      draws: row.draws,
      winRate,
    };
  });
}
