import {
  createInvite,
  getInviteByToken,
  acceptInvite,
  declineInvite,
  cancelInvite,
  getLobbyState,
} from '../services/invite.service.js';
import { getGameState } from '../services/game.service.js';

export async function handleCreateInvite(req, res, next) {
  try {
    const invite = await createInvite(req.userId, req.body?.category);
    res.status(201).json({ invite });
  } catch (err) {
    next(err);
  }
}

export async function handleGetInvite(req, res, next) {
  try {
    const invite = await getInviteByToken(req.params.token, req.userId);
    res.status(200).json({ invite });
  } catch (err) {
    next(err);
  }
}

export async function handleAcceptInvite(req, res, next) {
  try {
    const result = await acceptInvite(req.params.token, req.userId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleDeclineInvite(req, res, next) {
  try {
    const invite = await declineInvite(req.params.token, req.userId);
    res.status(200).json({ invite });
  } catch (err) {
    next(err);
  }
}

export async function handleCancelInvite(req, res, next) {
  try {
    const invite = await cancelInvite(req.params.token, req.userId);
    const io = req.app.get('io');
    if (io && invite.matchId) {
      io.to(`match:${invite.matchId}`).emit('room:state', {
        matchId: invite.matchId,
        category: invite.category,
        status: 'CANCELLED',
        players: [],
      });
    }
    res.status(200).json({ invite });
  } catch (err) {
    next(err);
  }
}

export async function handleGetLobby(req, res, next) {
  try {
    const lobby = await getLobbyState(req.params.matchId, req.userId);
    res.status(200).json({ lobby });
  } catch (err) {
    next(err);
  }
}

export async function handleGetGameState(req, res, next) {
  try {
    const state = await getGameState(req.params.matchId, req.userId);
    res.status(200).json({ state });
  } catch (err) {
    next(err);
  }
}
