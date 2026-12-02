import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const BASE_URL = "https://inference.moss.dev/v1";
const MODEL = "openai/gpt-6-astra";
const OUTPUT_TOKEN_CAP = 7_000;
const REQUEST_TIMEOUT_MS = 290_000;
const args = process.argv.slice(2);
const execute = args.includes("--execute");
const oneExtra = args.includes("--one-extra");
const outAt = args.indexOf("--out");
const outFile = outAt >= 0 ? args[outAt + 1] : "evidence/inference/long-context-audit-results.json";
if (outAt >= 0 && !outFile) throw new Error("--out requires a path");

function parseEnv(text) {
  const values = {};
  for (const raw of text.split(/\r?\n/)) {
    const match = raw.trim().match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match) values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

async function credentials() {
  let env = {};
  try {
    env = parseEnv(await readFile(".env", "utf8"));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const projectId = process.env.MOSS_PROJECT_ID || env.MOSS_PROJECT_ID;
  const projectKey = process.env.MOSS_PROJECT_KEY || env.MOSS_PROJECT_KEY;
  if (!projectId || !projectKey) {
    throw new Error("Missing MOSS_PROJECT_ID or MOSS_PROJECT_KEY in .env or the environment.");
  }
  return { projectId, projectKey };
}

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  const secret = /^(?:authorization|api[_-]?key|project[_-]?key|access[_-]?token|refresh[_-]?token|id[_-]?token|secret|cookie|set-cookie|password)$/i;
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [
      key,
      secret.test(key) ? "[redacted]" : redact(nested),
    ]),
  );
}

function safeHeaders(headers) {
  const names = [
    "content-type",
    "x-moss-request-id",
    "x-ratelimit-limit",
    "x-ratelimit-remaining",
    "x-ratelimit-reset",
    "retry-after",
  ];
  return Object.fromEntries(
    names.flatMap((name) => {
      const value = headers.get(name);
      return value ? [[name, value]] : [];
    }),
  );
}

function hasCompletionResponse(body) {
  const usage = body?.usage;
  const choice = body?.choices?.[0];
  return (
    body?.object === "chat.completion" &&
    Array.isArray(body.choices) &&
    typeof choice?.message?.content === "string" &&
    Number.isFinite(usage?.prompt_tokens) &&
    Number.isFinite(usage?.completion_tokens) &&
    Number.isFinite(usage?.total_tokens)
  );
}

async function call(auth, body) {
  const startedAt = new Date().toISOString();
  const started = performance.now();
  const authorization = `Bearer ${auth.projectId}:${auth.projectKey}`;
  const request = {
    method: "POST",
    url: `${BASE_URL}/chat/completions`,
    headers: redact({
      Authorization: authorization,
      "Content-Type": "application/json",
      "X-Moss-Cache": "off",
      "X-Moss-System-Prompt": "off",
    }),
    body: redact(body),
  };
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
        "X-Moss-Cache": "off",
        "X-Moss-System-Prompt": "off",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const raw = await response.text();
    let responseBody;
    try {
      responseBody = raw ? JSON.parse(raw) : null;
    } catch {
      responseBody = {
        omitted: "Non-JSON response body omitted.",
        byteLength: Buffer.byteLength(raw),
      };
    }
    return {
      request,
      response: {
        status: response.status,
        statusText: response.statusText,
        headers: safeHeaders(response.headers),
        body: redact(responseBody),
      },
      timing: {
        startedAt,
        elapsedMs: Math.round((performance.now() - started) * 100) / 100,
      },
    };
  } catch (error) {
    return {
      request,
      error: {
        name: error?.name ?? "Error",
        message: error?.message ?? String(error),
      },
      timing: {
        startedAt,
        elapsedMs: Math.round((performance.now() - started) * 100) / 100,
      },
    };
  }
}

const corpus = await readFile("evidence/tasks/advanced-audit-results.json", "utf8");
const prompts = [
  "Review this sanitized Moss Tasks evidence. Reconstruct the lifecycle, separate observed facts from analysis, note record-quality risks, and provide a checklist a reviewer could use. Do not claim new API calls occurred.",
  "Use this sanitized Moss Tasks evidence as a long-input test. Design checks for schema validation, polling, idempotency, cancellation, cost reconciliation, file retention, errors, and logging. Mark proposed checks separately from evidence-backed conclusions. Do not claim new API calls occurred.",
  "Review this sanitized Moss Tasks evidence from an implementation point of view. Identify contract details, likely failure cases, useful monitoring signals, and the next tests I should run. Do not claim new API calls occurred.",
  "Review this sanitized Moss Tasks evidence for cost and reliability. Explain how to reconcile task usage, browser charges, delayed traffic charges, retries, cancellations, and client timeouts. End with a practical checklist. Do not claim new API calls occurred.",
];
const selectedPrompts = oneExtra ? [prompts[3]] : prompts.slice(0, 3);

const evidence = {
  classification: execute ? "REAL TESTED" : "NOT TESTED",
  suite: "Moss Inference API - long-context evidence-analysis suite",
  documentation: {
    modelPriceBasis: "Moss Models page reviewed before execution: openai/gpt-6-astra is listed at $10.00 per 1M input tokens and $50.00 per 1M output tokens as of 2026-11-05.",
    baseUrl: BASE_URL,
  },
  safeguards: {
    paidRequestLimit: selectedPrompts.length,
    model: MODEL,
    outputTokenCapPerRequest: OUTPUT_TOKEN_CAP,
    responseCache: "off",
    retrieval: "not used",
    corpus: "Sanitized locally generated advanced Tasks evidence; no credentials or cookies are included.",
    expectedMaximumOutputCostUsd: 1.05,
    expectedApproximateInputCostUsd: "About $0.8-$1.0 per request using regular input pricing; cache-write fields and returned usage are needed for a full reconciliation.",
    purpose: "Meaningful long-context integration, evidence-integrity, and cost-accounting tests requested by the project owner.",
  },
  tests: [],
};

if (!execute) {
  evidence.reason = "No --execute flag supplied; no authenticated request was made.";
  console.log(JSON.stringify(evidence, null, 2));
  process.exit(0);
}

const absoluteOut = resolve(outFile);
await mkdir(dirname(absoluteOut), { recursive: true });
await writeFile(absoluteOut, `${JSON.stringify({ ...evidence, executionState: "RUNNING" }, null, 2)}\n`, "utf8");

try {
  const auth = await credentials();
  for (let index = 0; index < selectedPrompts.length; index += 1) {
    const body = {
      model: MODEL,
      stream: false,
      max_tokens: OUTPUT_TOKEN_CAP,
      messages: [
        {
          role: "user",
          content: `${selectedPrompts[index]}\n\n--- BEGIN SANITIZED EVIDENCE ---\n${corpus}\n--- END SANITIZED EVIDENCE ---`,
        },
      ],
    };
    const result = await call(auth, body);
    result.label = `Long-context evidence analysis ${index + 1}`;
    result.expected = "200 with a non-streaming completion and usage metadata. Actual returned usage, not planned caps, determines billed cost.";
    result.result =
      result.response?.status === 200 && hasCompletionResponse(result.response?.body)
        ? "passed"
        : "failed";
    evidence.tests.push(result);
    await writeFile(absoluteOut, `${JSON.stringify({ ...evidence, executionState: "RUNNING" }, null, 2)}\n`, "utf8");
    if (result.result === "failed") break;
  }
} catch (error) {
  evidence.classification = "NOT TESTED";
  evidence.blocker = { name: error?.name ?? "Error", message: error?.message ?? String(error) };
}

await writeFile(absoluteOut, `${JSON.stringify(evidence, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ classification: evidence.classification, tests: evidence.tests.map(({ label, result, response, timing, error }) => ({ label, result, status: response?.status, usage: response?.body?.usage, timing, error })) }, null, 2));
if (evidence.classification !== "REAL TESTED" || evidence.tests.some((test) => test.result === "failed")) process.exitCode = 1;
