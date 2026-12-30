import { PrismaClient } from '@prisma/client';
import { dsaQuestions } from './dsa-questions.js';

const prisma = new PrismaClient();

const SCHEMA_TEXT = `departments(id, name)
employees(id, name, dept_id, salary, email)
customers(id, name, city)
orders(id, customer_id, amount, status)

Sample rows:
departments: (1,'Engineering'), (2,'Design'), (3,'Sales')
employees:
  (1,'Alice',1,95000,'alice@acme.io')
  (2,'Bob',1,82000,'bob@acme.io')
  (3,'Carol',2,76000,'carol@acme.io')
  (4,'David',3,82000,'david@acme.io')
  (5,'Eve',1,110000,'alice@acme.io')
  (6,'Frank',2,68000,'frank@acme.io')
customers: (1,'Maya','Delhi'), (2,'Liam','Mumbai'), (3,'Noah','Delhi'), (4,'Zoe','Pune')
orders: (1,1,250,'paid'), (2,1,150,'paid'), (3,2,500,'pending'), (4,3,300,'paid'), (5,3,200,'cancelled')`;

const questions = [
  // ================= DEBUGGING (8) =================
  {
    slug: 'dbg-off-by-one-loop',
    category: 'DEBUGGING',
    title: 'Off-by-One Loop',
    difficulty: 'easy',
    prompt: 'This loop throws or adds `undefined` (`NaN`). Fix the buggy line so it sums every element of `nums`.',
    code: `function sumArray(nums) {
  let total = 0;
  for (let i = 0; i <= nums.length; i++) {
    total += nums[i];
  }
  return total;
}`,
    buggyLine: 'for (let i = 0; i <= nums.length; i++) {',
    expectedAnswer: {
      acceptedFixes: [
        'for (let i = 0; i < nums.length; i++) {',
        'for(let i = 0; i < nums.length; i++){',
        'for (let i = 0; i <= nums.length - 1; i++) {',
        'for(let i = 0; i <= nums.length - 1; i++){',
      ],
    },
  },
  {
    slug: 'dbg-assignment-in-if',
    category: 'DEBUGGING',
    title: 'Assignment Instead of Equality',
    difficulty: 'easy',
    prompt: '`isAdmin` always returns `true`. Fix the buggy condition line.',
    code: `function isAdmin(user) {
  if (user.role = 'admin') {
    return true;
  }
  return false;
}`,
    buggyLine: "if (user.role = 'admin') {",
    expectedAnswer: {
      acceptedFixes: [
        "if (user.role === 'admin') {",
        'if (user.role === "admin") {',
        "if (user.role == 'admin') {",
        'if (user.role == "admin") {',
      ],
    },
  },
  {
    slug: 'dbg-missing-return',
    category: 'DEBUGGING',
    title: 'Missing Return in Map',
    difficulty: 'easy',
    prompt: '`doubleAll([1, 2, 3])` returns `[undefined, undefined, undefined]`. Fix the buggy line.',
    code: `function doubleAll(nums) {
  return nums.map((n) => {
    n * 2;
  });
}`,
    buggyLine: 'n * 2;',
    expectedAnswer: {
      acceptedFixes: ['return n * 2;', 'return n * 2'],
    },
  },
  {
    slug: 'dbg-numeric-sort',
    category: 'DEBUGGING',
    title: 'Broken Numeric Sort',
    difficulty: 'easy',
    prompt: '`[10, 2, 30].sort()` returns `[10, 2, 30]` because JS sorts as strings. Fix the buggy line to sort ascending numerically.',
    code: `function sortAsc(nums) {
  return nums.sort();
}`,
    buggyLine: 'return nums.sort();',
    expectedAnswer: {
      acceptedFixes: [
        'return nums.sort((a, b) => a - b);',
        'return nums.sort((a,b) => a - b);',
        'return nums.sort((a, b) => a - b)',
        'return nums.sort((a,b)=>a-b);',
      ],
    },
  },
  {
    slug: 'dbg-missing-await',
    category: 'DEBUGGING',
    title: 'Missing Await',
    difficulty: 'medium',
    prompt: '`getUsername` returns `undefined` because `fetchUser` returns a Promise. Fix the buggy line.',
    code: `async function getUsername(id) {
  const user = fetchUser(id);
  return user.name;
}`,
    buggyLine: 'const user = fetchUser(id);',
    expectedAnswer: {
      acceptedFixes: ['const user = await fetchUser(id);', 'const user = await fetchUser(id)'],
    },
  },
  {
    slug: 'dbg-string-immutable',
    category: 'DEBUGGING',
    title: 'Ignored String Method Return',
    difficulty: 'easy',
    prompt: '`shout("hi")` returns `"hi"` instead of `"HI"`. Fix the buggy line.',
    code: `function shout(word) {
  word.toUpperCase();
  return word;
}`,
    buggyLine: 'word.toUpperCase();',
    expectedAnswer: {
      acceptedFixes: [
        'word = word.toUpperCase();',
        'word = word.toUpperCase()',
        'return word.toUpperCase();',
        'return word.toUpperCase()',
      ],
    },
  },
  {
    slug: 'dbg-wrong-logical-operator',
    category: 'DEBUGGING',
    title: 'Wrong Range Check Operator',
    difficulty: 'easy',
    prompt: '`isValidScore` returns `true` for `-5` and `200`. Fix the buggy line so only scores from 0 to 100 inclusive are valid.',
    code: `function isValidScore(score) {
  return score >= 0 || score <= 100;
}`,
    buggyLine: 'return score >= 0 || score <= 100;',
    expectedAnswer: {
      acceptedFixes: [
        'return score >= 0 && score <= 100;',
        'return score >= 0 && score <= 100',
        'return score <= 100 && score >= 0;',
      ],
    },
  },
  {
    slug: 'dbg-const-reassign',
    category: 'DEBUGGING',
    title: 'Reassigning a Const Counter',
    difficulty: 'easy',
    prompt: 'This throws `TypeError: Assignment to constant variable`. Fix the buggy line.',
    code: `function countEvens(nums) {
  const count = 0;
  for (const n of nums) {
    if (n % 2 === 0) count++;
  }
  return count;
}`,
    buggyLine: 'const count = 0;',
    expectedAnswer: {
      acceptedFixes: ['let count = 0;', 'let count = 0'],
    },
  },

  // ================= OUTPUT PREDICTION (8) =================
  {
    slug: 'out-coercion-plus-minus',
    category: 'OUTPUT_PREDICTION',
    title: 'String & Number Coercion',
    difficulty: 'easy',
    prompt: 'What does this snippet print?',
    code: `console.log('5' + 3);
console.log('5' - 3);`,
    expectedAnswer: { output: '53\n2' },
  },
  {
    slug: 'out-var-loop-timeout',
    category: 'OUTPUT_PREDICTION',
    title: 'Loop Closure with var',
    difficulty: 'medium',
    prompt: 'What does this snippet print?',
    code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}`,
    expectedAnswer: { output: '3\n3\n3' },
  },
  {
    slug: 'out-array-length-truncate',
    category: 'OUTPUT_PREDICTION',
    title: 'Mutating Array Length',
    difficulty: 'medium',
    prompt: 'What does this snippet print?',
    code: `const arr = [10, 20, 30, 40];
arr.length = 2;
console.log(arr[2]);
console.log(arr.length);`,
    expectedAnswer: { output: 'undefined\n2' },
  },
  {
    slug: 'out-object-reference',
    category: 'OUTPUT_PREDICTION',
    title: 'Object Reference Sharing',
    difficulty: 'easy',
    prompt: 'What does this snippet print?',
    code: `const a = { score: 1 };
const b = a;
b.score = 9;
console.log(a.score);`,
    expectedAnswer: { output: '9' },
  },
  {
    slug: 'out-postfix-prefix',
    category: 'OUTPUT_PREDICTION',
    title: 'Postfix vs Prefix Increment',
    difficulty: 'easy',
    prompt: 'What does this snippet print?',
    code: `let x = 5;
console.log(x++);
console.log(++x);`,
    expectedAnswer: { output: '5\n7' },
  },
  {
    slug: 'out-or-fallback',
    category: 'OUTPUT_PREDICTION',
    title: 'Logical OR Default',
    difficulty: 'easy',
    prompt: 'What does this snippet print?',
    code: `console.log(0 || 'fallback');
console.log(0 ?? 'fallback');`,
    expectedAnswer: { output: 'fallback\n0' },
  },
  {
    slug: 'out-typeof-null-array',
    category: 'OUTPUT_PREDICTION',
    title: 'Classic typeof Quirks',
    difficulty: 'easy',
    prompt: 'What does this snippet print?',
    code: `console.log(typeof null);
console.log(typeof []);`,
    expectedAnswer: { output: 'object\nobject' },
  },
  {
    slug: 'out-spread-override',
    category: 'OUTPUT_PREDICTION',
    title: 'Object Spread Override',
    difficulty: 'easy',
    prompt: 'What does this snippet print?',
    code: `const base = { a: 1, b: 2 };
const next = { ...base, b: 20, c: 3 };
console.log(next.a, next.b, next.c);`,
    expectedAnswer: { output: '1 20 3' },
  },

  // ================= SQL (8) =================
  {
    slug: 'sql-high-salary-filter',
    category: 'SQL',
    title: 'High Earners',
    difficulty: 'easy',
    prompt: 'Return the `name` and `salary` of employees earning more than 90000.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery: 'SELECT name, salary FROM employees WHERE salary > 90000',
      orderMatters: false,
      expectedRows: [
        { name: 'Alice', salary: 95000 },
        { name: 'Eve', salary: 110000 },
      ],
    },
  },
  {
    slug: 'sql-delhi-customers-ordered',
    category: 'SQL',
    title: 'Delhi Customers Sorted',
    difficulty: 'easy',
    prompt: 'Return the `name` of customers in `Delhi`, ordered alphabetically ascending.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery: "SELECT name FROM customers WHERE city = 'Delhi' ORDER BY name ASC",
      orderMatters: true,
      expectedRows: [{ name: 'Maya' }, { name: 'Noah' }],
    },
  },
  {
    slug: 'sql-employee-dept-join',
    category: 'SQL',
    title: 'Employees in Design',
    difficulty: 'easy',
    prompt: 'Return the employee `name` and department name as `dept` for everyone in the `Design` department.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery:
        "SELECT e.name, d.name AS dept FROM employees e JOIN departments d ON e.dept_id = d.id WHERE d.name = 'Design'",
      orderMatters: false,
      expectedRows: [
        { name: 'Carol', dept: 'Design' },
        { name: 'Frank', dept: 'Design' },
      ],
    },
  },
  {
    slug: 'sql-count-per-department',
    category: 'SQL',
    title: 'Headcount per Department',
    difficulty: 'medium',
    prompt: 'Return each department `name` and its employee count as `headcount`.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery:
        'SELECT d.name, COUNT(e.id) AS headcount FROM departments d JOIN employees e ON e.dept_id = d.id GROUP BY d.name',
      orderMatters: false,
      expectedRows: [
        { name: 'Engineering', headcount: 3 },
        { name: 'Design', headcount: 2 },
        { name: 'Sales', headcount: 1 },
      ],
    },
  },
  {
    slug: 'sql-duplicate-emails',
    category: 'SQL',
    title: 'Find Duplicate Emails',
    difficulty: 'medium',
    prompt: 'Return any `email` that appears more than once in `employees`.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery: 'SELECT email FROM employees GROUP BY email HAVING COUNT(*) > 1',
      orderMatters: false,
      expectedRows: [{ email: 'alice@acme.io' }],
    },
  },
  {
    slug: 'sql-second-highest-salary',
    category: 'SQL',
    title: 'Second-Highest Salary',
    difficulty: 'medium',
    prompt: 'Return the second-highest distinct salary from `employees` as `salary`.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery:
        'SELECT MAX(salary) AS salary FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)',
      orderMatters: false,
      expectedRows: [{ salary: 95000 }],
    },
  },
  {
    slug: 'sql-paid-totals-by-customer',
    category: 'SQL',
    title: 'Total Paid per Customer',
    difficulty: 'medium',
    prompt: 'Return customer `name` and their total `paid` order amount as `total`.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery:
        "SELECT c.name, SUM(o.amount) AS total FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid' GROUP BY c.name",
      orderMatters: false,
      expectedRows: [
        { name: 'Maya', total: 400 },
        { name: 'Noah', total: 300 },
      ],
    },
  },
  {
    slug: 'sql-customers-no-orders',
    category: 'SQL',
    title: 'Customers Without Orders',
    difficulty: 'medium',
    prompt: 'Return the `name` of customers who have never placed an order.',
    code: SCHEMA_TEXT,
    expectedAnswer: {
      referenceQuery:
        'SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL',
      orderMatters: false,
      expectedRows: [{ name: 'Zoe' }],
    },
  },
];

async function main() {
  const allQuestions = [...questions, ...dsaQuestions];
  for (const q of allQuestions) {
    await prisma.question.upsert({
      where: { slug: q.slug },
      update: {
        category: q.category,
        title: q.title,
        prompt: q.prompt,
        code: q.code,
        buggyLine: q.buggyLine ?? null,
        expectedAnswer: q.expectedAnswer,
        difficulty: q.difficulty,
      },
      create: q,
    });
  }

  const counts = await prisma.question.groupBy({
    by: ['category'],
    _count: { _all: true },
  });

  console.log('Seeded questions:', counts.map((c) => `${c.category}=${c._count._all}`).join(', '));
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
