import { getSqlChallengePool } from '../config/sqlDb.js';
import { checkDsaAnswer } from './judge0.service.js';
import { checkDsaWithJdoodle, isJdoodleConfigured } from './jdoodle.service.js';
import { generateAllStarterCodes } from './dsaHarness.js';

const MAX_SQL_LENGTH = 1000;
const MAX_SQL_ROWS = 50;

const FORBIDDEN_SQL_RE =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|GRANT|REVOKE|COPY|EXECUTE|PREPARE|DEALLOCATE|VACUUM|ANALYZE|LOCK|SET|RESET|SHOW|CALL|DO|PG_SLEEP|PG_CATALOG|INFORMATION_SCHEMA|PG_READ_FILE|PG_LS_DIR|DBLINK)\b/i;

export function sanitizeQuestion(question) {
  const base = {
    id: question.id,
    slug: question.slug,
    category: question.category,
    title: question.title,
    prompt: question.prompt,
    code: question.code,
    buggyLine: question.buggyLine,
    difficulty: question.difficulty,
  };

  if (question.category === 'DSA' && question.expectedAnswer?.signature) {
    base.signature = question.expectedAnswer.signature;
    base.examples = question.expectedAnswer.examples || [];
    base.constraints = question.expectedAnswer.constraints || [];
    base.starterCode = generateAllStarterCodes(question.expectedAnswer.signature);
  }

  return base;
}

export function normalizeDebugLine(line) {
  return String(line ?? '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function checkDebuggingAnswer(question, submittedAnswer) {
  const normalized = normalizeDebugLine(submittedAnswer);
  if (!normalized) {
    return { correct: false, message: 'Please enter your fixed line.' };
  }

  const acceptedFixes = question.expectedAnswer?.acceptedFixes || [];
  const correct = acceptedFixes.some((fix) => normalizeDebugLine(fix) === normalized);
  return {
    correct,
    message: correct ? 'Correct fix!' : 'Not quite — try again next time.',
  };
}

export function normalizeOutput(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

export function checkOutputAnswer(question, submittedAnswer) {
  const actual = normalizeOutput(submittedAnswer);
  const expected = normalizeOutput(question.expectedAnswer?.output);
  const correct = actual.length > 0 && actual === expected;

  return {
    correct,
    message: correct ? 'Exact match!' : 'Output did not match.',
  };
}

export function validateSqlQuery(rawQuery) {
  if (typeof rawQuery !== 'string') {
    return { valid: false, error: 'SQL query must be text.' };
  }

  let query = rawQuery.trim();
  if (!query) {
    return { valid: false, error: 'Please enter a SELECT query.' };
  }
  if (query.length > MAX_SQL_LENGTH) {
    return { valid: false, error: 'Query is too long.' };
  }

  // Strip a single trailing semicolon, then block any remaining semicolons (no multi-statement SQL).
  if (query.endsWith(';')) {
    query = query.slice(0, -1).trim();
  }
  if (query.includes(';')) {
    return { valid: false, error: 'Only a single SELECT statement is allowed.' };
  }
  if (query.includes('--') || query.includes('/*') || query.includes('*/')) {
    return { valid: false, error: 'SQL comments are not allowed.' };
  }
  if (!/^SELECT\b/i.test(query)) {
    return { valid: false, error: 'Only SELECT queries are allowed.' };
  }
  if (FORBIDDEN_SQL_RE.test(query)) {
    return { valid: false, error: 'Query contains disallowed SQL keywords.' };
  }

  return { valid: true, query };
}

function normalizeCell(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  const str = String(value).trim();
  return str;
}

function canonicalRow(row) {
  const out = {};
  const keys = Object.keys(row || {}).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  for (const key of keys) {
    out[key.toLowerCase()] = normalizeCell(row[key]);
  }
  return JSON.stringify(out);
}

export function compareSqlRows(actualRows, expectedRows, orderMatters = false) {
  if (!Array.isArray(actualRows) || !Array.isArray(expectedRows)) return false;
  if (actualRows.length !== expectedRows.length) return false;

  const actual = actualRows.map(canonicalRow);
  const expected = expectedRows.map(canonicalRow);

  if (!orderMatters) {
    actual.sort();
    expected.sort();
  }

  return actual.every((row, idx) => row === expected[idx]);
}

export async function checkSqlAnswer(question, submittedAnswer) {
  const validation = validateSqlQuery(submittedAnswer);
  if (!validation.valid) {
    return { correct: false, message: validation.error };
  }

  const pool = getSqlChallengePool();
  if (!pool) {
    return {
      correct: false,
      unavailable: true,
      message: 'SQL challenge database is not configured yet.',
    };
  }

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN READ ONLY');
    await client.query('SET LOCAL statement_timeout = 2000');

    const wrapped = `SELECT * FROM (${validation.query}) AS _q LIMIT ${MAX_SQL_ROWS + 1}`;
    const result = await client.query(wrapped);
    await client.query('ROLLBACK');

    if (result.rows.length > MAX_SQL_ROWS) {
      return { correct: false, message: `Query returned more than ${MAX_SQL_ROWS} rows.` };
    }

    const expectedRows = question.expectedAnswer?.expectedRows || [];
    const orderMatters = Boolean(question.expectedAnswer?.orderMatters);
    const correct = compareSqlRows(result.rows, expectedRows, orderMatters);

    return {
      correct,
      rowCount: result.rows.length,
      message: correct ? 'Query returned the expected result!' : 'Returned rows do not match expected output.',
    };
  } catch {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }
    // Never expose raw PostgreSQL errors that could reveal schema or server internals.
    return {
      correct: false,
      message: 'SQL error: check your query syntax, table names, and column names.',
    };
  } finally {
    if (client) client.release();
  }
}

export async function checkAnswer(question, submittedAnswer, options = {}) {
  switch (question.category) {
    case 'DEBUGGING':
      return checkDebuggingAnswer(question, submittedAnswer);
    case 'OUTPUT_PREDICTION':
      return checkOutputAnswer(question, submittedAnswer);
    case 'SQL':
      return checkSqlAnswer(question, submittedAnswer);
    case 'DSA':
      return isJdoodleConfigured()
        ? checkDsaWithJdoodle(question, submittedAnswer, options.language)
        : checkDsaAnswer(question, submittedAnswer, options.language);
    default:
      return { correct: false, message: 'Unsupported question category.' };
  }
}
