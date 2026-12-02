import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const BASE_URL = "https://inference.moss.dev/v1";
const MODEL = "moss/fastlane-1";
const REQUEST_TIMEOUT_MS = 90_000;
const REQUEST_HEADERS = {
  "Content-Type": "application/json",
  "X-Moss-Cache": "off",
  "X-Moss-System-Prompt": "off",
};
const args = process.argv.slice(2);
const execute = args.includes("--execute");
const usageCapture = args.includes("--usage-capture");
const outAt = args.indexOf("--out");
const outFile = outAt >= 0 ? args[outAt + 1] : "evidence/inference/real-test-results.json";

if (outAt >= 0 && !outFile) throw new Error("--out requires a path");

function parseEnv(text) {
  const values = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    const [, name, rawValue] = match;
    values[name] = rawValue.trim().replace(/^(['"])(.*)\1$/, "$2");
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
  const sensitiveField = /^(?:authorization|api[_-]?key|project[_-]?key|access[_-]?token|refresh[_-]?token|id[_-]?token|secret|cookie|set-cookie|password)$/i;
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [
      key,
      sensitiveField.test(key)
        ? "[redacted]"
        : redact(nested),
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

async function call({ label, auth, method, path, body, headers = {} }) {
  const startedAt = new Date().toISOString();
  const started = performance.now();
  const authorization = `Bearer ${auth.projectId}:${auth.projectKey}`;
  const recordedRequest = {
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
    let responseBody = null;
    try {
      responseBody = raw ? JSON.parse(raw) : null;
    } catch {
      // Keep unknown server responses out of the saved evidence.
      responseBody = {
        omitted: "Non-JSON response body omitted.",
        byteLength: Buffer.byteLength(raw),
      };
    }
    return {
      label,
      request: recordedRequest,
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
      label,
      request: recordedRequest,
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

const evidence = {
  classification: execute ? "REAL TESTED" : "NOT TESTED",
  suite: "Moss Inference API checks",
  documentation: {
    reviewed: [
      "https://docs.moss.dev/docs/api-reference/v1/inference/models",
      "https://docs.moss.dev/docs/api-reference/v1/inference/chat-completions",
      "https://docs.moss.dev/docs/inference/pricing",
      "https://docs.moss.dev/docs/inference/errors-and-limits",
    ],
    baseUrl: BASE_URL,
  },
  safeguards: {
    paidRequestLimit: 1,
    outputTokenCap: usageCapture ? 16 : 64,
    responseCache: "off",
    projectSystemPrompt: "off",
    indexes: "not supplied (retrieval disabled)",
    mode: usageCapture ? "usage-capture" : "full",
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

try {
  const auth = await credentials();
  const models = await call({
    label: "Authenticated model-list preflight",
    auth,
    method: "GET",
    path: "/models",
  });
  models.expected = "200 with an OpenAI-compatible list of available models.";
  models.result =
    models.response?.status === 200 &&
    models.response.body?.object === "list" &&
    Array.isArray(models.response.body?.data)
      ? "passed"
      : "failed";
  evidence.tests.push(models);

  const ids = Array.isArray(models.response?.body?.data)
    ? models.response.body.data.map((item) => item?.id).filter(Boolean)
    : [];
  const completionBody = usageCapture
    ? {
        model: MODEL,
        stream: false,
        max_tokens: 16,
        temperature: 0,
        messages: [{ role: "user", content: "Reply with exactly: MOSS_OK" }],
      }
    : {
        model: MODEL,
        stream: false,
        max_tokens: 64,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: "In exactly three short bullet points, explain why API input validation matters.",
          },
        ],
      };

  if (models.response?.status !== 200) {
    evidence.tests.push({
      label: "Minimal paid chat completion",
      result: "not run",
      expected: "A successful authenticated model-list preflight before spending credits.",
      reason: "Credit-protection guard stopped the paid request after a failed preflight.",
    });
  } else if (!ids.includes(MODEL)) {
    evidence.tests.push({
      label: "Minimal paid chat completion",
      result: "not run",
      expected: `${MODEL} must appear in the authenticated model list before spending credits.`,
      observed: `Model list did not contain ${MODEL}.`,
      reason: "Credit-protection guard stopped the paid request.",
    });
  } else {
    const completion = await call({
      label: "Minimal paid chat completion",
      auth,
      method: "POST",
      path: "/chat/completions",
      body: completionBody,
      headers: REQUEST_HEADERS,
    });
    completion.expected = "200 with a non-streaming completion and usage metadata.";
    const completionBodyResponse = completion.response?.body;
    const expectedText = usageCapture ? "MOSS_OK" : null;
    const returnedText = completionBodyResponse?.choices?.[0]?.message?.content?.trim();
    completion.result =
      completion.response?.status === 200 &&
      hasCompletionResponse(completionBodyResponse) &&
      (expectedText === null || returnedText === expectedText)
        ? "passed"
        : "failed";
    evidence.tests.push(completion);

    if (!usageCapture) {
      const invalidTools = await call({
        label: "Input validation negative case",
        auth,
        method: "POST",
        path: "/chat/completions",
        body: { ...completionBody, tools: {} },
        headers: REQUEST_HEADERS,
      });
      invalidTools.expected = "400 because tools must be an array of objects, not an object.";
      const invalidError = invalidTools.response?.body?.error;
      invalidTools.observed = invalidError?.message ?? null;
      invalidTools.result =
        invalidTools.response?.status === 400 &&
        invalidError?.code === "invalid_request_error" &&
        /tools must be a list/i.test(invalidError?.message ?? "")
          ? "passed"
          : "failed";
      evidence.tests.push(invalidTools);
    }
  }
} catch (error) {
  evidence.classification = "NOT TESTED";
  evidence.blocker = { name: error?.name ?? "Error", message: error?.message ?? String(error) };
}

await writeFile(absoluteOut, `${JSON.stringify(evidence, null, 2)}\n`, "utf8");
console.log(JSON.stringify(evidence, null, 2));

if (evidence.classification !== "REAL TESTED" || evidence.tests.some((test) => test.result === "failed")) {
  process.exitCode = 1;
}
