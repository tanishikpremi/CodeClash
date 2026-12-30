import { Router } from 'express';
import {
  handleCreateInvite,
  handleGetInvite,
  handleAcceptInvite,
  handleDeclineInvite,
  handleCancelInvite,
} from '../controllers/invite.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { inviteLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth);
router.post('/', inviteLimiter, handleCreateInvite);
router.get('/:token', handleGetInvite);
router.post('/:token/accept', handleAcceptInvite);
router.post('/:token/decline', handleDeclineInvite);
router.post('/:token/cancel', handleCancelInvite);

export default router;
