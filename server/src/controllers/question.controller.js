import { prisma } from '../config/db.js';
import { checkAnswer, sanitizeQuestion } from '../services/question.service.js';

const VALID_CATEGORIES = new Set(['DEBUGGING', 'OUTPUT_PREDICTION', 'SQL', 'DSA']);

export async function getQuestionsSummary(_req, res, next) {
  try {
    const groups = await prisma.question.groupBy({
      by: ['category'],
      _count: { _all: true },
    });
    const counts = { DEBUGGING: 0, OUTPUT_PREDICTION: 0, SQL: 0, DSA: 0 };
    for (const g of groups) counts[g.category] = g._count._all;
    res.status(200).json({
      counts,
      total: counts.DEBUGGING + counts.OUTPUT_PREDICTION + counts.SQL + counts.DSA,
    });
  } catch (err) {
    next(err);
  }
}

export async function listQuestions(req, res, next) {
  try {
    const category = req.query.category ? String(req.query.category).toUpperCase() : undefined;
    if (category && !VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }

    const questions = await prisma.question.findMany({
      where: category ? { category } : undefined,
      orderBy: [{ category: 'asc' }, { slug: 'asc' }],
    });

    res.status(200).json({ questions: questions.map(sanitizeQuestion) });
  } catch (err) {
    next(err);
  }
}

export async function checkQuestionAnswer(req, res, next) {
  try {
    const question = await prisma.question.findUnique({ where: { id: req.params.id } });
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    const result = await checkAnswer(question, req.body?.answer, { language: req.body?.language });
    res.status(result.unavailable ? 503 : 200).json(result);
  } catch (err) {
    next(err);
  }
}
