import type { SuiteResult } from "./types.ts";

export function formatReport(result: SuiteResult): string {
  const lines: string[] = [];
  lines.push("Prompt Eval \u2014 " + result.name);
  lines.push("=".repeat(40));
  for (const c of result.cases) {
    const status = c.ok ? "PASS" : "FAIL";
    lines.push("[" + status + "] " + c.id + "  (" + c.durationMs + "ms)");
    if (c.error) lines.push("    error: " + c.error);
    for (const check of c.checks) {
      if (!check.ok) lines.push("    \u2717 " + check.type + ": " + check.detail);
    }
  }
  lines.push("");
  lines.push("Result: " + result.passed + "/" + result.total + " passed, " + result.failed + " failed");
  return lines.join("\n");
}

export function toJson(result: SuiteResult): string {
  return JSON.stringify(result, null, 2);
}
