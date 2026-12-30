import test from 'node:test';
import assert from 'node:assert/strict';
import { signToken, verifyToken } from './jwt.js';

test('signToken and verifyToken roundtrip userId and reject tampered tokens', () => {
  const token = signToken('user_123');
  const payload = verifyToken(token);
  assert.equal(payload.sub, 'user_123');

  assert.throws(() => verifyToken(`${token}x`));
  assert.throws(() => verifyToken('not.a.jwt'));
});
