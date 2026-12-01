export interface Expectation {
  equals?: string;
  contains?: string[];
  notContains?: string[];
  /** Regular expression sources (compiled with the `s` flag). */
  matches?: string[];
  minChars?: number;
  maxChars?: number;
  /** Output must parse as JSON. */
  json?: boolean;
  /** Top-level keys required when `json` is true. */
  requiredKeys?: string[];
  /** Assertions against a dotted path, e.g. "user.name" or "items[0].id". */
  jsonPath?: Array<{ path: string; equals: unknown }>;
}

export interface TestCase {
  id: string;
  input: string;
  system?: string;
  expect: Expectation;
}

export interface Suite {
  name?: string;
  cases: TestCase[];
}

export type Target = (input: string, system?: string) => Promise<string>;

export interface CheckResult {
  type: string;
  ok: boolean;
  detail: string;
}

export interface CaseResult {
  id: string;
  output: string;
  ok: boolean;
  checks: CheckResult[];
  error?: string;
  durationMs: number;
}

export interface SuiteResult {
  name: string;
  total: number;
  passed: number;
  failed: number;
  cases: CaseResult[];
}
