import { Router } from 'express';
import { listAvatars, updateMe, getPublicProfile } from '../controllers/auth.controller.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/avatars', listAvatars);
router.patch('/me', requireAuth, updateMe);
router.get('/:username', optionalAuth, getPublicProfile);

export default router;
