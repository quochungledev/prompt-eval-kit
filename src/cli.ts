#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { formatReport, toJson } from "./report.ts";
import { runSuite } from "./runner.ts";
import { demoTarget, httpChatTarget } from "./targets.ts";
import type { Suite, Target } from "./types.ts";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(name);
}

async function main(): Promise<void> {
  const suitePath = arg("--suite");
  if (!suitePath) {
    console.error("Usage: prompt-eval --suite <path> [--target demo|http] [--json] [--out report.json] [--no-fail]");
    process.exit(2);
  }
  const suite = JSON.parse(await readFile(suitePath, "utf8")) as Suite;

  const targetName = arg("--target") ?? (process.env.OPENAI_API_KEY ? "http" : "demo");
  let target: Target;
  if (targetName === "http") {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error("OPENAI_API_KEY is required for --target http");
      process.exit(2);
    }
    target = httpChatTarget({
      apiKey,
      baseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
      model: process.env.CHAT_MODEL ?? "gpt-4o-mini",
    });
  } else {
    target = demoTarget();
  }

  const result = await runSuite(suite, target, {
    concurrency: Number(arg("--concurrency") ?? "4"),
    timeoutMs: Number(arg("--timeout") ?? "30000"),
    retries: Number(arg("--retries") ?? "1"),
  });

  if (hasFlag("--json")) {
    console.log(toJson(result));
  } else {
    console.log(formatReport(result));
  }

  const out = arg("--out");
  if (out) {
    await writeFile(out, toJson(result) + "\n", "utf8");
    if (!hasFlag("--json")) console.log("\nReport written to " + out);
  }

  if (result.failed > 0 && !hasFlag("--no-fail")) process.exit(1);
}

await main();
