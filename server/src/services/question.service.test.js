import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkDebuggingAnswer,
  checkOutputAnswer,
  validateSqlQuery,
  compareSqlRows,
  sanitizeQuestion,
} from './question.service.js';

test('debugging checker ignores extra spaces', () => {
  const q = {
    category: 'DEBUGGING',
    expectedAnswer: { acceptedFixes: ['for (let i = 0; i < nums.length; i++) {'] },
  };
  assert.equal(checkDebuggingAnswer(q, '  for   (let i = 0;  i < nums.length; i++) {  ').correct, true);
  assert.equal(checkDebuggingAnswer(q, 'for (let i = 0; i <= nums.length; i++) {').correct, false);
});

test('output prediction checker normalizes line endings and whitespace', () => {
  const q = {
    category: 'OUTPUT_PREDICTION',
    expectedAnswer: { output: '53\n2' },
  };
  assert.equal(checkOutputAnswer(q, ' 53 \r\n 2 \n').correct, true);
  assert.equal(checkOutputAnswer(q, '53\n3').correct, false);
});

test('sql validator allows single SELECT and blocks unsafe queries', () => {
  assert.equal(validateSqlQuery('SELECT name FROM employees WHERE salary > 90000;').valid, true);
  assert.equal(validateSqlQuery('SELECT * FROM employees; DROP TABLE employees').valid, false);
  assert.equal(validateSqlQuery('DELETE FROM employees').valid, false);
  assert.equal(validateSqlQuery('SELECT pg_sleep(5)').valid, false);
  assert.equal(validateSqlQuery('SELECT * FROM employees -- comment').valid, false);
  assert.equal(validateSqlQuery('SELECT * FROM information_schema.tables').valid, false);
  assert.equal(validateSqlQuery('').valid, false);
});

test('sql row comparator respects orderMatters flag and numeric strings', () => {
  const expected = [
    { name: 'Alice', salary: 95000 },
    { name: 'Eve', salary: 110000 },
  ];
  const reversed = [
    { name: 'Eve', salary: '110000' },
    { name: 'Alice', salary: '95000' },
  ];
  assert.equal(compareSqlRows(reversed, expected, false), true);
  assert.equal(compareSqlRows(reversed, expected, true), false);
});

test('sanitizeQuestion strips expectedAnswer', () => {
  const clean = sanitizeQuestion({
    id: '1',
    slug: 'x',
    category: 'DEBUGGING',
    title: 'T',
    prompt: 'P',
    code: 'C',
    buggyLine: 'B',
    difficulty: 'easy',
    expectedAnswer: { secret: true },
  });
  assert.equal('expectedAnswer' in clean, false);
});
