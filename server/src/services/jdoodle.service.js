import { env } from '../config/env.js';
import { canonicalJson, wrapAllTestsForRunner } from './dsaHarness.js';

export const JDOODLE_LANGUAGES = {
  javascript: { language: 'nodejs', versionIndex: '4', label: 'JavaScript (Node.js)' },
  python: { language: 'python3', versionIndex: '4', label: 'Python 3' },
  cpp: { language: 'cpp17', versionIndex: '1', label: 'C++ 17' },
  java: { language: 'java', versionIndex: '4', label: 'Java' },
};

export function isJdoodleConfigured() {
  return Boolean(env.jdoodleClientId && env.jdoodleClientSecret);
}

function normalizeLines(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim()
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export async function checkDsaWithJdoodle(question, sourceCode, languageKey = 'javascript') {
  const lang = JDOODLE_LANGUAGES[String(languageKey || 'javascript').toLowerCase()];
  if (!lang) {
    return { correct: false, message: 'Unsupported language selected.' };
  }

  const code = String(sourceCode ?? '').trim();
  if (!code) {
    return { correct: false, message: 'Please write your solution inside the function before submitting.' };
  }
  if (code.length > 20000) {
    return { correct: false, message: 'Solution exceeds maximum allowed length.' };
  }

  if (!isJdoodleConfigured()) {
    return {
      correct: false,
      unavailable: true,
      message: 'JDoodle API is not configured. Add JDOODLE_CLIENT_ID and JDOODLE_CLIENT_SECRET to server/.env.',
    };
  }

  const signature = question.expectedAnswer?.signature;
  const testCases = question.expectedAnswer?.testCases || [];
  if (!signature || !testCases.length) {
    return { correct: false, unavailable: true, message: 'No test cases configured for this question.' };
  }

  // Batch all test cases into ONE JDoodle execution to conserve free daily quota.
  const script = wrapAllTestsForRunner(code, signature, testCases, languageKey);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(env.jdoodleApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        clientId: env.jdoodleClientId,
        clientSecret: env.jdoodleClientSecret,
        script,
        language: lang.language,
        versionIndex: lang.versionIndex,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        correct: false,
        unavailable: true,
        message: data.error || `JDoodle HTTP ${res.status}`,
      };
    }

    const output = String(data.output ?? '');
    if (data.statusCode && data.statusCode !== 200) {
      return {
        correct: false,
        message: `Execution error: ${output.slice(0, 260) || 'Unknown error'}`,
      };
    }

    const lines = normalizeLines(output);
    let passed = 0;

    for (let i = 0; i < testCases.length; i++) {
      const expected = canonicalJson(testCases[i].expected);
      const actual = lines[i];

      if (actual === undefined) {
        return {
          correct: false,
          passed,
          total: testCases.length,
          message: `Test ${i + 1}/${testCases.length} produced no output. ${output.slice(0, 180)}`,
        };
      }

      if (actual !== expected) {
        return {
          correct: false,
          passed,
          total: testCases.length,
          message: `Test ${i + 1}/${testCases.length} failed: got ${actual}, expected ${expected}`,
        };
      }

      passed += 1;
    }

    return {
      correct: true,
      passed,
      total: testCases.length,
      message: `All ${testCases.length}/${testCases.length} test cases passed!`,
    };
  } catch (err) {
    return {
      correct: false,
      unavailable: true,
      message: err.name === 'AbortError' ? 'JDoodle request timed out.' : 'JDoodle service unreachable.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
