import test from "node:test";
import assert from "node:assert/strict";
import { runSuite } from "../src/runner.ts";
import type { Suite, Target } from "../src/types.ts";

function suite(): Suite {
  return {
    name: "t",
    cases: [
      { id: "a", input: "x", expect: { equals: "x" } },
      { id: "b", input: "x", expect: { equals: "y" } },
    ],
  };
}

test("runSuite counts pass and fail", async () => {
  const target: Target = async (input) => input;
  const result = await runSuite(suite(), target, { concurrency: 2 });
  assert.equal(result.total, 2);
  assert.equal(result.passed, 1);
  assert.equal(result.failed, 1);
  assert.equal(result.cases[0].ok, true);
  assert.equal(result.cases[1].ok, false);
});

test("retries recover transient transport errors", async () => {
  let attempts = 0;
  const target: Target = async () => {
    attempts += 1;
    if (attempts === 1) throw new Error("boom");
    return "ok";
  };
  const s: Suite = { cases: [{ id: "r", input: "x", expect: { equals: "ok" } }] };
  const result = await runSuite(s, target, { retries: 1, concurrency: 1 });
  assert.equal(result.passed, 1);
  assert.ok(result.cases[0].durationMs >= 0);
});

test("timeout is recorded as an error", async () => {
  const target: Target = () => new Promise<string>(() => {});
  const s: Suite = { cases: [{ id: "slow", input: "x", expect: { contains: ["a"] } }] };
  const result = await runSuite(s, target, { timeoutMs: 25, retries: 0 });
  assert.equal(result.failed, 1);
  assert.match(result.cases[0].error ?? "", /timeout/);
});

test("concurrency does not drop cases", async () => {
  const cases = Array.from({ length: 10 }, (_, i) => ({ id: "c" + i, input: String(i), expect: { equals: String(i) } }));
  const result = await runSuite({ cases }, async (input) => input, { concurrency: 3 });
  assert.equal(result.total, 10);
  assert.equal(result.passed, 10);
});
