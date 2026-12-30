import test from 'node:test';
import assert from 'node:assert/strict';
import { signToken } from '../utils/jwt.js';
import { requireAuth, optionalAuth } from './auth.js';

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
}

test('requireAuth blocks missing/invalid tokens and attaches req.userId for valid JWT', () => {
  const resMissing = mockRes();
  let nextCalled = false;
  requireAuth({ headers: {} }, resMissing, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resMissing.statusCode, 401);

  const resBad = mockRes();
  requireAuth({ headers: { authorization: 'Bearer invalid.token.here' } }, resBad, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resBad.statusCode, 401);

  const reqGood = { headers: { authorization: `Bearer ${signToken('player_42')}` } };
  const resGood = mockRes();
  requireAuth(reqGood, resGood, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(reqGood.userId, 'player_42');
});

test('optionalAuth passes through anonymously on bad token and populates userId on valid token', () => {
  let called = 0;
  const reqBad = { headers: { authorization: 'Bearer bad' } };
  optionalAuth(reqBad, mockRes(), () => {
    called += 1;
  });
  assert.equal(called, 1);
  assert.equal(reqBad.userId, undefined);

  const reqGood = { headers: { authorization: `Bearer ${signToken('player_99')}` } };
  optionalAuth(reqGood, mockRes(), () => {
    called += 1;
  });
  assert.equal(called, 2);
  assert.equal(reqGood.userId, 'player_99');
});
