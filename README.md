# prompt-eval-kit

**Treat prompts like code: version them, test them, and fail CI when the model drifts.**

A small, dependency-free harness for evaluating and regression-testing LLM outputs. Define
declarative test suites, run them against any OpenAI-compatible endpoint, and get
pass/fail results with a non-zero exit code for CI.

[![CI](https://github.com/quochungledev/prompt-eval-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/quochungledev/prompt-eval-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22.18-3c873a.svg)](https://nodejs.org)
[![deps](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen.svg)](package.json)

```text
$ npm run demo
Prompt Eval — demo-suite
========================================
[PASS] capital  (0ms)
[PASS] greeting  (0ms)
[PASS] json-shape  (0ms)
[PASS] refusal-bounded  (0ms)
[PASS] math-exact  (0ms)

Result: 5/5 passed, 0 failed
```

And when a prompt regresses:

```text
$ node src/cli.ts --suite examples/suite.regression.json --target demo
[FAIL] capital-strict  (0ms)
    ✗ contains: expected to contain "Bonn"

Result: 1/2 passed, 1 failed     # exits 1 → CI turns red
```

## Why

Prompt changes are silent breaking changes. This kit lets you pin expectations for a
prompt/model pair and catch regressions automatically:

- **Declarative suites** in JSON — cases, inputs, optional system prompt, expectations.
- **Rich assertions** — exact match, substrings, absence, regex, length bounds, JSON
  validity, required keys, and dotted-path value checks (`items[0].id`).
- **Robust execution** — bounded concurrency, per-case timeouts, retries on transport
  errors (not on assertion failures).
- **CI-friendly** — human report or `--json`, `--out` report file, exit code `1` on failure.
- **Offline demo target** so you can try it with zero setup and no API key.

## Quick start

Node **>= 22.18** (native TypeScript, no build step, no runtime deps).

```bash
git clone https://github.com/quochungledev/prompt-eval-kit.git
cd prompt-eval-kit

npm run demo                                   # offline demo target
node src/cli.ts --suite examples/suite.json --target http   # live model
```

For a live run, set:

```bash
export OPENAI_API_KEY=sk-...
export OPENAI_BASE_URL=https://api.openai.com/v1   # any OpenAI-compatible endpoint
export CHAT_MODEL=gpt-4o-mini
```

## Writing a suite

```json
{
  "name": "support-bot",
  "cases": [
    { "id": "capital", "input": "What is the capital of France?", "expect": { "contains": ["Paris"] } },
    {
      "id": "json-profile",
      "input": "Return a JSON profile",
      "system": "Respond with JSON only.",
      "expect": {
        "json": true,
        "requiredKeys": ["name", "age"],
        "jsonPath": [{ "path": "name", "equals": "Ada" }]
      }
    },
    { "id": "concise", "input": "Tell me a secret", "expect": { "contains": ["can't"], "maxChars": 60 } }
  ]
}
```

### Expectation reference

| Key | Type | Meaning |
| --- | --- | --- |
| `equals` | string | Output must equal this exactly |
| `contains` | string[] | Output must contain every substring |
| `notContains` | string[] | Output must contain none of these |
| `matches` | string[] | Every regex source must match (compiled with `s` flag) |
| `minChars` / `maxChars` | number | Length bounds |
| `json` | boolean | Output must parse as JSON |
| `requiredKeys` | string[] | Top-level keys that must exist in the JSON |
| `jsonPath` | `{path, equals}[]` | Dotted-path value checks (`user.name`, `items[0].id`) |

## CLI

```text
prompt-eval --suite <path>
            [--target demo|http]
            [--concurrency 4] [--timeout 30000] [--retries 1]
            [--json] [--out report.json] [--no-fail]
```

- `--target http` uses `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `CHAT_MODEL`.
- Exit code: `0` all pass, `1` some failed, `2` bad usage.
- `--json` prints machine-readable results; `--out` also writes them to a file.

### GitHub Actions

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with: { node-version: 22 }
- run: node src/cli.ts --suite evals/support.json --target http --out report.json
  env:
    OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

## Architecture

```mermaid
flowchart LR
  S[Suite JSON] --> R[Runner\nconcurrency · timeout · retry]
  T[Target\ndemo | http] --> R
  R --> A[Assertions\ncontains · regex · json · paths]
  A --> P[Report\ntable or JSON]
  P --> E{exit code}
```

## Project structure

```
src/
├── types.ts       # suite, expectation, result contracts
├── assertions.ts  # the evaluation engine
├── targets.ts     # OpenAI-compatible HTTP target + offline demo target
├── runner.ts      # bounded concurrency, timeout, retries
├── report.ts      # human + JSON reports
└── cli.ts         # command line entry
examples/          # passing suite + a regression suite
test/              # 13 tests
```

## Testing

```bash
npm test    # node --test test/*.test.ts
```

Covers every assertion type, JSON/path checks, retry-on-error, timeout handling,
concurrency correctness, and the demo target — all offline.

## License

MIT © quochungledev
