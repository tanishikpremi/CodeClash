import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateStarterCode,
  generateAllStarterCodes,
  wrapForJudge0,
  wrapAllTestsForRunner,
} from './dsaHarness.js';

const twoSumSig = {
  name: 'twoSum',
  params: [
    { name: 'nums', type: 'int[]' },
    { name: 'target', type: 'int' },
  ],
  returnType: 'int[]',
};

test('generateAllStarterCodes produces clean LeetCode stubs for all 4 languages', () => {
  const stubs = generateAllStarterCodes(twoSumSig);
  assert.match(stubs.javascript, /function twoSum\(nums, target\)/);
  assert.match(stubs.python, /def twoSum\(nums, target\):/);
  assert.match(stubs.cpp, /vector<int> twoSum\(vector<int>& nums, int target\)/);
  assert.match(stubs.java, /public int\[\] twoSum\(int\[\] nums, int target\)/);
});

test('wrapForJudge0 invokes user function and serializes JSON output', () => {
  const js = wrapForJudge0(generateStarterCode(twoSumSig, 'javascript'), twoSumSig, [[2, 7, 11], 9], 'javascript');
  assert.match(js, /twoSum\(\[2,7,11\], 9\)/);
  assert.match(js, /JSON\.stringify\(__result\)/);

  const py = wrapForJudge0(generateStarterCode(twoSumSig, 'python'), twoSumSig, [[2, 7, 11], 9], 'python');
  assert.match(py, /json\.dumps\(__result/);

  const cpp = wrapForJudge0(generateStarterCode(twoSumSig, 'cpp'), twoSumSig, [[2, 7, 11], 9], 'cpp');
  assert.match(cpp, /int main\(\)/);
  assert.match(cpp, /\{2, 7, 11\}/);

  const java = wrapForJudge0(generateStarterCode(twoSumSig, 'java'), twoSumSig, [[2, 7, 11], 9], 'java');
  assert.match(java, /public class Main/);
  assert.match(java, /new int\[\]\{2, 7, 11\}/);
});

test('wrapAllTestsForRunner batches multiple test cases into one execution', () => {
  const cases = [
    { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
    { args: [[3, 2, 4], 6], expected: [1, 2] },
  ];
  const js = wrapAllTestsForRunner(generateStarterCode(twoSumSig, 'javascript'), twoSumSig, cases, 'javascript');
  assert.equal((js.match(/console\.log/g) || []).length, 2);

  const py = wrapAllTestsForRunner(generateStarterCode(twoSumSig, 'python'), twoSumSig, cases, 'python');
  assert.equal((py.match(/print\(json\.dumps/g) || []).length, 2);
});
