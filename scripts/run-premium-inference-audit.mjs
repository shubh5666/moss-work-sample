import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const BASE_URL = "https://inference.moss.dev/v1";
const MODEL = "openai/gpt-6-astra";
const OUTPUT_TOKEN_CAP = 80_000;
const REQUEST_TIMEOUT_MS = 15 * 60_000;
const args = process.argv.slice(2);
const execute = args.includes("--execute");
const outAt = args.indexOf("--out");
const outFile = outAt >= 0 ? args[outAt + 1] : "evidence/inference/premium-audit-results.json";
if (outAt >= 0 && !outFile) throw new Error("--out requires a path");

function parseEnv(text) {
  const values = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match) values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

async function credentials() {
  let fileValues = {};
  try {
    fileValues = parseEnv(await readFile(".env", "utf8"));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const projectId = process.env.MOSS_PROJECT_ID || fileValues.MOSS_PROJECT_ID;
  const projectKey = process.env.MOSS_PROJECT_KEY || fileValues.MOSS_PROJECT_KEY;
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

async function call({ auth, method, path, body, headers = {} }) {
  const startedAt = new Date().toISOString();
  const started = performance.now();
  const authorization = `Bearer ${auth.projectId}:${auth.projectKey}`;
  const request = {
    method,
    url: `${BASE_URL}${path}`,
    headers: redact({ Authorization: authorization, ...headers }),
    body: redact(body ?? null),
  };
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: { Authorization: authorization, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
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

const body = {
  model: MODEL,
  stream: false,
  max_tokens: OUTPUT_TOKEN_CAP,
  messages: [{
    role: "user",
    content: "Write a detailed Moss Inference API testing plan for an engineering work sample. Cover endpoint contracts, authentication, streaming, model parameters, structured output, retrieval isolation, caching and cost accounting, retries, Tasks lifecycle and cancellation, logging, security, and a prioritized test matrix. Include concrete assertions, example request and response shapes with placeholder secrets, and failure-handling guidance. Keep the sections distinct, focus on useful edge cases, and aim for roughly 65,000 to 75,000 tokens without repeating sections just to add length. Do not present the plan as evidence that a test already ran."
  }],
};

const evidence = {
  classification: execute ? "REAL TESTED" : "NOT TESTED",
  suite: "Moss Inference API - premium long-form integration blueprint",
  documentation: {
    modelPriceBasis: "Moss Models page reviewed immediately before execution: openai/gpt-6-astra is listed at $10.00 per 1M input tokens and $50.00 per 1M output tokens as of 2026-11-05.",
    maximumExpectedModelOutputCostUsd: 4,
    baseUrl: BASE_URL,
  },
  safeguards: {
    paidRequestLimit: 1,
    model: MODEL,
    outputTokenCap: OUTPUT_TOKEN_CAP,
    responseCache: "off",
    indexes: "not supplied (retrieval disabled)",
    purpose: "Produce a long-form API quality blueprint within the requested $4-$6 total-credit range.",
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
await writeFile(absoluteOut, `${JSON.stringify({ ...evidence, executionState: "RUNNING", note: "Authenticated preflight and paid completion have not yet been recorded." }, null, 2)}\n`, "utf8");

try {
  const auth = await credentials();
  const models = await call({ auth, method: "GET", path: "/models" });
  models.label = "Authenticated model-list preflight";
  models.expected = `200 with ${MODEL} available before the paid request.`;
  const ids = Array.isArray(models.response?.body?.data) ? models.response.body.data.map((model) => model?.id) : [];
  models.result = models.response?.status === 200 && ids.includes(MODEL) ? "passed" : "failed";
  evidence.tests.push(models);

  if (models.result === "passed") {
    const completion = await call({
      auth,
      method: "POST",
      path: "/chat/completions",
      body,
      headers: { "Content-Type": "application/json", "X-Moss-Cache": "off", "X-Moss-System-Prompt": "off" },
    });
    completion.label = "Premium long-form integration blueprint";
    completion.expected = "200 with a non-streaming completion and usage metadata; actual charges must be read from the returned usage, not inferred from the cap.";
    completion.result =
      completion.response?.status === 200 && hasCompletionResponse(completion.response?.body)
        ? "passed"
        : "failed";
    evidence.tests.push(completion);
  } else {
    evidence.tests.push({ label: "Premium long-form integration blueprint", result: "not run", reason: "The authenticated preflight did not confirm the selected model; the paid request was blocked." });
  }
} catch (error) {
  evidence.classification = "NOT TESTED";
  evidence.blocker = { name: error?.name ?? "Error", message: error?.message ?? String(error) };
}

await writeFile(absoluteOut, `${JSON.stringify(evidence, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ classification: evidence.classification, tests: evidence.tests.map(({ label, result, response, timing, error }) => ({ label, result, status: response?.status, usage: response?.body?.usage, timing, error })) }, null, 2));
if (evidence.classification !== "REAL TESTED" || evidence.tests.some((test) => test.result === "failed")) process.exitCode = 1;
