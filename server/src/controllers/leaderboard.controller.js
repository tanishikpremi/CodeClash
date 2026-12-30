import { getGlobalLeaderboard } from '../services/leaderboard.service.js';

export async function handleGetLeaderboard(req, res, next) {
  try {
    const players = await getGlobalLeaderboard(req.query.limit);
    res.status(200).json({ players, updatedAt: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}
