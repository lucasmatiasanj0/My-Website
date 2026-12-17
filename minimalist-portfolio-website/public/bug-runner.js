// Runs visitor code for the fix-the-bug challenges, off the main thread.
// Loaded by lib/bug-puzzles.ts; the page terminates it after 1 second.
self.onmessage = async (e) => {
  const { code, tests } = e.data;
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const results = [];
  for (const test of tests) {
    try {
      const fn = new AsyncFunction(code + "\n;\n" + test);
      const value = await fn();
      results.push({ ok: value === true });
    } catch (err) {
      results.push({ ok: false, error: String((err && err.message) || err) });
    }
  }
  self.postMessage(results);
};
