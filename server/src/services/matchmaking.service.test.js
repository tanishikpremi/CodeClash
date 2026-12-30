import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveMatchCategory, SPECIFIC_CATEGORIES } from './matchmaking.service.js';

test('resolveMatchCategory matches identical specific categories and rejects mismatched ones', () => {
  assert.equal(resolveMatchCategory('SQL', 'SQL'), 'SQL');
  assert.equal(resolveMatchCategory('DEBUGGING', 'DEBUGGING'), 'DEBUGGING');
  assert.equal(resolveMatchCategory('SQL', 'DEBUGGING'), null);
});

test('resolveMatchCategory lets RANDOM match timed categories and isolates DSA', () => {
  assert.equal(resolveMatchCategory('RANDOM', 'SQL'), 'SQL');
  assert.equal(resolveMatchCategory('OUTPUT_PREDICTION', 'RANDOM'), 'OUTPUT_PREDICTION');
  assert.equal(SPECIFIC_CATEGORIES.includes(resolveMatchCategory('RANDOM', 'RANDOM')), true);
  assert.equal(resolveMatchCategory('DSA', 'DSA'), 'DSA');
  assert.equal(resolveMatchCategory('DSA', 'RANDOM'), null);
  assert.equal(resolveMatchCategory('DSA', 'DEBUGGING'), null);
});
