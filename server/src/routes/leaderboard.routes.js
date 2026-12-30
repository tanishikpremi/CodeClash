import { Router } from 'express';
import { handleGetLeaderboard } from '../controllers/leaderboard.controller.js';

const router = Router();

router.get('/', handleGetLeaderboard);

export default router;
