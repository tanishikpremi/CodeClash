import { Router } from 'express';
import {
  getQuestionsSummary,
  listQuestions,
  checkQuestionAnswer,
} from '../controllers/question.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/summary', getQuestionsSummary);
router.get('/', requireAuth, listQuestions);
router.post('/:id/check', requireAuth, checkQuestionAnswer);

export default router;
