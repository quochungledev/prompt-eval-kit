import test from "node:test";
import assert from "node:assert/strict";
import { evaluate } from "../src/assertions.ts";

test("contains and notContains", () => {
  const r = evaluate("The capital is Paris.", { contains: ["Paris"], notContains: ["London"] });
  assert.equal(r.ok, true);
  assert.equal(r.checks.length, 2);
});

test("contains fails when missing", () => {
  const r = evaluate("Bonn", { contains: ["Paris"] });
  assert.equal(r.ok, false);
  assert.equal(r.checks[0].ok, false);
});

test("regex matching with dotall", () => {
  const r = evaluate("line one\nline two", { matches: ["line one\\s+line two"] });
  assert.equal(r.ok, true);
});

test("length bounds", () => {
  assert.equal(evaluate("abc", { minChars: 2, maxChars: 3 }).ok, true);
  assert.equal(evaluate("abc", { maxChars: 2 }).ok, false);
});

test("json validation with required keys and paths", () => {
  const out = JSON.stringify({ user: { name: "Ada" }, items: [{ id: 7 }] });
  const r = evaluate(out, {
    json: true,
    requiredKeys: ["user"],
    jsonPath: [
      { path: "user.name", equals: "Ada" },
      { path: "items[0].id", equals: 7 },
    ],
  });
  assert.equal(r.ok, true, JSON.stringify(r.checks));
});

test("json validation fails on invalid json", () => {
  const r = evaluate("{not json", { json: true });
  assert.equal(r.ok, false);
});

test("jsonPath reports mismatch", () => {
  const r = evaluate(JSON.stringify({ a: 1 }), { json: true, jsonPath: [{ path: "a", equals: 2 }] });
  assert.equal(r.ok, false);
  assert.match(r.checks[r.checks.length - 1].detail, /expected 2 got 1/);
});
