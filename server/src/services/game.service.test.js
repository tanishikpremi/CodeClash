import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePoints,
  determineWinner,
  isUntimedCategory,
  getQuestionCountForCategory,
} from './game.service.js';

test('calculatePoints awards 0 for wrong answers, 100-120 for timed, and flat 100 for untimed DSA', () => {
  assert.equal(calculatePoints(false, 1000, 300000), 0);
  assert.equal(calculatePoints(true, 0, 300000), 120);
  assert.equal(calculatePoints(true, 150000, 300000), 110);
  assert.equal(calculatePoints(true, 300000, 300000), 100);
  assert.equal(calculatePoints(true, 999999, 300000, true), 100);
  assert.equal(calculatePoints(false, 999999, 300000, true), 0);
});

test('DSA is untimed with 1 question per match', () => {
  assert.equal(isUntimedCategory('DSA'), true);
  assert.equal(isUntimedCategory('SQL'), false);
  assert.equal(getQuestionCountForCategory('DSA'), 1);
  assert.equal(getQuestionCountForCategory('DEBUGGING'), 5);
});

test('determineWinner ranks by correctCount, then lower totalTimeMs, then draw', () => {
  assert.equal(
    determineWinner(
      { userId: 'a', correctCount: 4, totalTimeMs: 90000 },
      { userId: 'b', correctCount: 3, totalTimeMs: 10000 },
    ),
    'a',
  );
  assert.equal(
    determineWinner(
      { userId: 'a', correctCount: 3, totalTimeMs: 45000 },
      { userId: 'b', correctCount: 3, totalTimeMs: 30000 },
    ),
    'b',
  );
  assert.equal(
    determineWinner(
      { userId: 'a', correctCount: 3, totalTimeMs: 30000 },
      { userId: 'b', correctCount: 3, totalTimeMs: 30000 },
    ),
    null,
  );
});
