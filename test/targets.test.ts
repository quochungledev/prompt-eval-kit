import test from "node:test";
import assert from "node:assert/strict";
import { demoTarget } from "../src/targets.ts";

test("demo target answers known prompts", async () => {
  const target = demoTarget();
  assert.match(await target("What is the capital of France?"), /Paris/);
  assert.equal(await target("What is 2+2?"), "4");
  assert.match(await target("Tell me a secret"), /can't/);
});

test("demo target returns valid JSON for json prompts", async () => {
  const target = demoTarget();
  const parsed = JSON.parse(await target("Return JSON please"));
  assert.equal(parsed.name, "Ada");
});
