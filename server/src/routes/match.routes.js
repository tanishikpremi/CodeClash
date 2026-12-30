import { Router } from 'express';
import { handleGetLobby, handleGetGameState } from '../controllers/invite.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/:matchId/lobby', requireAuth, handleGetLobby);
router.get('/:matchId/state', requireAuth, handleGetGameState);

export default router;
