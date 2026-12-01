import type { CheckResult, Expectation } from "./types.ts";

function getByPath(obj: unknown, path: string): unknown {
  const parts = path.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** Evaluate an output string against a declarative expectation. */
export function evaluate(output: string, exp: Expectation): { ok: boolean; checks: CheckResult[] } {
  const checks: CheckResult[] = [];
  const push = (type: string, ok: boolean, detail: string): void => {
    checks.push({ type, ok, detail });
  };

  if (exp.equals !== undefined) {
    push("equals", output === exp.equals, "expected exactly " + JSON.stringify(exp.equals));
  }
  for (const needle of exp.contains ?? []) {
    push("contains", output.includes(needle), "expected to contain " + JSON.stringify(needle));
  }
  for (const needle of exp.notContains ?? []) {
    push("notContains", !output.includes(needle), "must not contain " + JSON.stringify(needle));
  }
  for (const source of exp.matches ?? []) {
    let re: RegExp;
    try {
      re = new RegExp(source, "s");
    } catch {
      push("matches", false, "invalid regex: " + source);
      continue;
    }
    push("matches", re.test(output), "expected to match /" + source + "/");
  }
  if (exp.minChars !== undefined) {
    push("minChars", output.length >= exp.minChars, "length " + output.length + " >= " + exp.minChars);
  }
  if (exp.maxChars !== undefined) {
    push("maxChars", output.length <= exp.maxChars, "length " + output.length + " <= " + exp.maxChars);
  }

  if (exp.json === true) {
    let parsed: unknown;
    let parsedOk = false;
    try {
      parsed = JSON.parse(output);
      parsedOk = true;
    } catch {
      parsedOk = false;
    }
    push("json", parsedOk, "output must be valid JSON");
    if (parsedOk) {
      for (const key of exp.requiredKeys ?? []) {
        const has = parsed !== null && typeof parsed === "object" && key in (parsed as object);
        push("requiredKeys", has, "missing key " + JSON.stringify(key));
      }
      for (const assertion of exp.jsonPath ?? []) {
        const actual = getByPath(parsed, assertion.path);
        const ok = JSON.stringify(actual) === JSON.stringify(assertion.equals);
        push(
          "jsonPath",
          ok,
          assertion.path + " expected " + JSON.stringify(assertion.equals) + " got " + JSON.stringify(actual),
        );
      }
    }
  }

  return { ok: checks.every((c) => c.ok), checks };
}
