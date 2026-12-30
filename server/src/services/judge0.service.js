import { env } from '../config/env.js';
import { canonicalJson, wrapForJudge0 } from './dsaHarness.js';

export const JUDGE0_LANGUAGES = {
  javascript: { id: 63, label: 'JavaScript (Node.js)' },
  python: { id: 71, label: 'Python 3' },
  cpp: { id: 54, label: 'C++ (GCC)' },
  java: { id: 62, label: 'Java (OpenJDK)' },
};

function normalizeStdout(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

function buildHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (env.judge0ApiKey) {
    headers['X-RapidAPI-Key'] = env.judge0ApiKey;
  }
  if (env.judge0ApiHost) {
    headers['X-RapidAPI-Host'] = env.judge0ApiHost;
  }
  return headers;
}

async function runSingleTestCase({ sourceCode, languageId, stdin = '', expectedOutput }) {
  const url = `${env.judge0ApiUrl}/submissions?base64_encoded=false&wait=true`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        source_code: sourceCode,
        language_id: languageId,
        stdin,
        expected_output: expectedOutput,
        cpu_time_limit: 2,
        memory_limit: 128000,
      }),
    });

    if (!res.ok) {
      return { ok: false, error: true, status: `Judge0 HTTP ${res.status}` };
    }

    const data = await res.json();
    const statusId = data.status?.id;
    const statusDesc = data.status?.description || 'Unknown';
    const stdout = normalizeStdout(data.stdout);

    if (statusId === 3) {
      return { ok: true, status: statusDesc, stdout };
    }

    if (statusId === 4 && stdout === normalizeStdout(expectedOutput)) {
      return { ok: true, status: 'Accepted', stdout };
    }

    const detail = data.compile_output || data.stderr || data.message || (stdout ? `got ${stdout}, expected ${expectedOutput}` : statusDesc);
    return {
      ok: false,
      status: statusDesc,
      detail: String(detail).slice(0, 260),
    };
  } catch (err) {
    return {
      ok: false,
      error: true,
      status: err.name === 'AbortError' ? 'Judge0 request timed out' : 'Judge0 service unreachable',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkDsaAnswer(question, sourceCode, language = 'javascript') {
  const langKey = String(language || 'javascript').toLowerCase();
  const lang = JUDGE0_LANGUAGES[langKey];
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

  const signature = question.expectedAnswer?.signature;
  const testCases = question.expectedAnswer?.testCases || [];
  if (!testCases.length) {
    return { correct: false, unavailable: true, message: 'No test cases configured for this question.' };
  }

  let passed = 0;
  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const isHarnessed = Boolean(signature && Array.isArray(tc.args));
    const wrappedCode = isHarnessed ? wrapForJudge0(code, signature, tc.args, langKey) : code;
    const expectedOutput = isHarnessed ? canonicalJson(tc.expected) : tc.expectedOutput;
    const stdin = isHarnessed ? '' : tc.stdin || '';

    const result = await runSingleTestCase({
      sourceCode: wrappedCode,
      languageId: lang.id,
      stdin,
      expectedOutput,
    });

    if (result.error) {
      return {
        correct: false,
        unavailable: true,
        passed,
        total: testCases.length,
        message: `${result.status}. Check JUDGE0_API_URL / key in server/.env.`,
      };
    }

    if (!result.ok) {
      return {
        correct: false,
        passed,
        total: testCases.length,
        message: `Test ${i + 1}/${testCases.length} failed (${result.status})${result.detail ? `: ${result.detail}` : ''}`,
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
}
