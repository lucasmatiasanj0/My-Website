/**
 * Puzzle data for the fix-the-bug section. Each test is the body of an async
 * function that runs after the visitor's code, in the same scope, and must
 * `return true` to pass. Every test runs on a fresh copy of the code.
 */
export type PuzzleId = "sum" | "transfer" | "memoize";

export interface Puzzle {
  id: PuzzleId;
  buggy: string;
  solution: string;
  tests: string[];
}

export const PUZZLES: Puzzle[] = [
  {
    id: "sum",
    buggy: `function sum(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length - 1; i++) {
    total += numbers[i];
  }
  return total;
}`,
    solution: `function sum(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total += numbers[i];
  }
  return total;
}`,
    tests: [
      "return sum([1, 2, 3]) === 6;",
      "return sum([]) === 0;",
      "return sum([5]) === 5;",
    ],
  },
  {
    id: "transfer",
    buggy: `let balance = 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function transfer(amount) {
  const current = balance;
  await sleep(10); // talking to the database...
  balance = current - amount;
}`,
    solution: `let balance = 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let queue = Promise.resolve();

async function transfer(amount) {
  // Run transfers one at a time, in order.
  const run = queue.then(async () => {
    const current = balance;
    await sleep(10);
    balance = current - amount;
  });
  queue = run.catch(() => {});
  return run;
}`,
    tests: [
      "balance = 100; await transfer(10); await transfer(10); return balance === 80;",
      "balance = 100; await Promise.all([transfer(30), transfer(20)]); return balance === 50;",
      "balance = 100; await Promise.all([1, 2, 3, 4, 5].map(() => transfer(10))); return balance === 50;",
    ],
  },
  {
    id: "memoize",
    buggy: `function memoize(fn) {
  let cached;
  let hasValue = false;
  return function (...args) {
    if (!hasValue) {
      cached = fn(...args);
      hasValue = true;
    }
    return cached;
  };
}`,
    solution: `function memoize(fn) {
  const cache = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (!cache.has(key)) {
      cache.set(key, fn(...args));
    }
    return cache.get(key);
  };
}`,
    tests: [
      "const square = memoize((x) => x * x); return square(2) === 4 && square(3) === 9;",
      "let calls = 0; const f = memoize((x) => { calls++; return x + 1; }); f(1); f(1); f(2); return calls === 2;",
      "const add = memoize((a, b) => a + b); return add(1, 22) === 23 && add(12, 2) === 14 && add(1, 22) === 23;",
    ],
  },
];

export interface TestResult {
  ok: boolean;
  error?: string;
}

/**
 * Runs code + tests in a throwaway Web Worker (public/bug-runner.js), killed after `timeoutMs`.
 * The visitor's code never runs on the page's main thread. Browser only.
 */
export function runInWorker(code: string, tests: string[], timeoutMs = 1000): Promise<TestResult[] | "timeout"> {
  return new Promise((resolve) => {
    const worker = new Worker("/bug-runner.js");
    const done = (value: TestResult[] | "timeout") => {
      clearTimeout(timer);
      worker.terminate();
      resolve(value);
    };
    const timer = setTimeout(() => done("timeout"), timeoutMs);
    worker.onmessage = (e: MessageEvent<TestResult[]>) => done(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      done(tests.map(() => ({ ok: false, error: e.message || "Syntax error" })));
    };
    worker.postMessage({ code, tests });
  });
}
