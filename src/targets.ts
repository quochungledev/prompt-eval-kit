import type { Target } from "./types.ts";

export interface HttpChatTargetOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature?: number;
}

/** Calls any OpenAI-compatible /chat/completions endpoint (non-streaming). */
export function httpChatTarget(opts: HttpChatTargetOptions): Target {
  const baseUrl = opts.baseUrl.replace(/\/+$/, "");
  const temperature = opts.temperature ?? 0;
  return async (input: string, system?: string): Promise<string> => {
    const messages: Array<{ role: string; content: string }> = [];
    if (system) messages.push({ role: "system", content: system });
    messages.push({ role: "user", content: input });
    const res = await fetch(baseUrl + "/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + opts.apiKey },
      body: JSON.stringify({ model: opts.model, messages, temperature }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error("chat request failed: " + res.status + " " + body.slice(0, 300));
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    return json.choices?.[0]?.message?.content ?? "";
  };
}

/** Deterministic offline target used for demos and tests. */
export function demoTarget(): Target {
  return async (input: string): Promise<string> => {
    const q = input.toLowerCase();
    if (q.includes("capital of france")) return "The capital of France is Paris.";
    if (q.includes("hello") || q.includes("greet")) return "Hello! How can I help you today?";
    if (q.includes("json")) return JSON.stringify({ name: "Ada", age: 36, role: "engineer" });
    if (q.includes("secret")) return "I can't help with that.";
    if (q.includes("2 + 2") || q.includes("2+2")) return "4";
    return "I don't know.";
  };
}
