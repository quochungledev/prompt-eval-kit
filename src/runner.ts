import { evaluate } from "./assertions.ts";
import type { CaseResult, Suite, SuiteResult, Target } from "./types.ts";

export interface RunOptions {
  concurrency?: number;
  timeoutMs?: number;
  retries?: number;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  if (!ms || ms <= 0) return promise;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout after " + ms + "ms")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  }) as Promise<T>;
}

async function runCase(
  testCase: Suite["cases"][number],
  target: Target,
  opts: RunOptions,
): Promise<CaseResult> {
  const start = performance.now();
  const retries = Math.max(0, opts.retries ?? 0);
  let output = "";
  let error: string | undefined;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      output = await withTimeout(
        Promise.resolve().then(() => target(testCase.input, testCase.system)),
        opts.timeoutMs ?? 0,
      );
      error = undefined;
      break;
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
  }

  const checks = error === undefined ? evaluate(output, testCase.expect).checks : [];
  const ok = error === undefined && checks.every((c) => c.ok);
  return {
    id: testCase.id,
    output,
    ok,
    checks,
    error,
    durationMs: Math.round(performance.now() - start),
  };
}

/** Run every case with bounded concurrency, timeouts, and retries (on transport errors). */
export async function runSuite(suite: Suite, target: Target, opts: RunOptions = {}): Promise<SuiteResult> {
  const concurrency = Math.max(1, opts.concurrency ?? 4);
  const results: CaseResult[] = new Array(suite.cases.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    for (;;) {
      const i = cursor;
      cursor += 1;
      if (i >= suite.cases.length) return;
      results[i] = await runCase(suite.cases[i], target, opts);
    }
  }

  const workers = Math.min(concurrency, Math.max(1, suite.cases.length));
  await Promise.all(Array.from({ length: workers }, () => worker()));

  const passed = results.filter((r) => r.ok).length;
  return {
    name: suite.name ?? "suite",
    total: results.length,
    passed,
    failed: results.length - passed,
    cases: results,
  };
}
