import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const BASE_URL = "https://inference.moss.dev/v1";
const REQUEST_TIMEOUT_MS = 90_000;
const args = process.argv.slice(2);
const execute = args.includes("--execute");
const advancedAudit = args.includes("--advanced-audit");
const outAt = args.indexOf("--out");
const outFile = outAt >= 0 ? args[outAt + 1] : "evidence/tasks/real-test-results.json";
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
  const sensitiveField = /^(?:authorization|api[_-]?key|project[_-]?(?:id|key)|access[_-]?token|refresh[_-]?token|id[_-]?token|secret|cookie|set-cookie|password|idempotency[_-]?key)$/i;
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [
      key,
      sensitiveField.test(key) ? "[redacted]" : redact(nested),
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

async function call({ label, auth, method, path, body, headers = {} }) {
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
    let responseBody = null;
    try {
      responseBody = raw ? JSON.parse(raw) : null;
    } catch {
      responseBody = {
        omitted: "Non-JSON response body omitted.",
        byteLength: Buffer.byteLength(raw),
      };
    }
    return {
      label,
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
      label,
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

const sleep = (milliseconds) => new Promise((resolveSleep) => setTimeout(resolveSleep, milliseconds));
const isTerminal = (status) => ["completed", "failed", "cancelled"].includes(status);
const isTaskResponse = (body) =>
  body?.object === "task" && typeof body?.id === "string" && typeof body?.status === "string";
const isFileListResponse = (body) => body?.object === "list" && Array.isArray(body?.data);
const missingIdFor = (id) => `${id.slice(0, -1)}${id.endsWith("0") ? "1" : "0"}`;

const VERIFIED_TARGET = "https://httpbin.org/html";
const EXPECTED_HEADING = "Herman Melville - Moby-Dick";
const ADVANCED_TARGET = "https://docs.moss.dev/docs/inference/quickstart";
const pollIntervalMs = advancedAudit ? 5000 : 2000;
const maxPolls = advancedAudit ? 130 : 46;
const taskBody = advancedAudit
  ? {
      goal:
        "Using only official Moss documentation, inspect the Inference quickstart, REST authentication, Chat Completions, Errors and limits, Tasks, Models, and Pricing pages. " +
        "Produce a detailed integration-readiness report. Verify every claim from the page before answering. Include the exact base URL and authentication format, " +
        "three request-contract checks, one documented validation error, task lifecycle and budget controls, cost guardrails, five source URLs, and five concrete test recommendations. " +
        "Call out any cross-page ambiguity rather than guessing.",
      environment: { type: "browser", start_url: ADVANCED_TARGET },
      model: "moss-advanced",
      effort: "high",
      output_schema: {
        type: "object",
        properties: {
          summary: { type: "string" },
          authentication: { type: "string" },
          contract_checks: { type: "array" },
          validation_case: { type: "string" },
          task_controls: { type: "string" },
          cost_guardrails: { type: "string" },
          sources: { type: "array" },
          test_recommendations: { type: "array" },
          ambiguities: { type: "array" },
        },
        required: [
          "summary",
          "authentication",
          "contract_checks",
          "validation_case",
          "task_controls",
          "cost_guardrails",
          "sources",
          "test_recommendations",
          "ambiguities",
        ],
        additionalProperties: false,
      },
      limits: { max_runtime_seconds: 600, max_cost_usd: 5.5 },
    }
  : {
      goal: "Read the page H1 and return its text exactly in the heading field.",
      environment: { type: "browser", start_url: VERIFIED_TARGET },
      model: "moss-fast",
      effort: "low",
      output_schema: {
        type: "object",
        properties: { heading: { type: "string" } },
        required: ["heading"],
        additionalProperties: false,
      },
      limits: { max_runtime_seconds: 60, max_cost_usd: 0.05 },
    };

const evidence = {
  classification: execute ? "REAL TESTED" : "NOT TESTED",
  suite: "Moss Tasks API test",
  documentation: {
    reviewed: [
      "https://docs.moss.dev/docs/api-reference/v1/inference/tasks",
      "https://docs.moss.dev/docs/inference/tasks",
      "https://docs.moss.dev/docs/inference/pricing",
    ],
    baseUrl: BASE_URL,
  },
  safeguards: {
    taskCount: 1,
    mode: advancedAudit ? "advanced-docs-audit" : "verified-h1",
    allowedStartUrl: advancedAudit ? ADVANCED_TARGET : VERIFIED_TARGET,
    ...(advancedAudit ? {} : { expectedHeading: EXPECTED_HEADING }),
    maxRuntimeSeconds: taskBody.limits.max_runtime_seconds,
    maxCostUsd: taskBody.limits.max_cost_usd,
    pollIntervalMs,
    activeTaskCancellation: "not performed; cancellation is called only after a terminal state",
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
  const create = await call({
    label: "Create browser task",
    auth,
    method: "POST",
    path: "/tasks",
    body: taskBody,
    headers: { "Content-Type": "application/json", "Idempotency-Key": randomUUID() },
  });
  create.expected = "202 with a queued task object and task ID.";
  create.result =
    create.response?.status === 202 && isTaskResponse(create.response.body)
      ? "passed"
      : "failed";
  evidence.tests.push(create);

  const taskId = create.response?.body?.id;
  if (create.result === "passed") {
    const polls = [];
    let current = create.response.body;
    for (let attempt = 0; attempt < maxPolls && !isTerminal(current?.status); attempt += 1) {
      await sleep(pollIntervalMs);
      const poll = await call({
        label: `Poll task status (${attempt + 1})`,
        auth,
        method: "GET",
        path: `/tasks/${encodeURIComponent(taskId)}`,
      });
      poll.expected = "200 with current task status, result, and usage when available.";
      poll.result =
        poll.response?.status === 200 && isTaskResponse(poll.response.body)
          ? "passed"
          : "failed";
      polls.push(poll);
      if (poll.result !== "passed") break;
      current = poll.response.body;
    }
    const schemaExpected = Boolean(taskBody.output_schema);
    const verificationPassed = current?.verification?.passed === true;
    evidence.tests.push({
      label: "Task lifecycle polling",
      expected: "The task reaches a terminal state within the configured maximum runtime plus polling overhead.",
      observedStatus: current?.status ?? null,
      terminal: isTerminal(current?.status),
      verificationPassed: current?.verification?.passed ?? null,
      finalTask: redact(current ?? null),
      polls,
      result:
        current?.status === "completed" && (!schemaExpected || verificationPassed)
          ? "passed"
          : "failed",
    });

    if (!advancedAudit && current?.status === "completed") {
      const rawHeading = current?.result?.output?.heading;
      const observedHeading = typeof rawHeading === "string" ? rawHeading.trim() : rawHeading;
      evidence.tests.push({
        label: "Task semantic result",
        expected: `heading exactly equals ${JSON.stringify(EXPECTED_HEADING)} from the independently verified target page.`,
        observed: observedHeading,
        verificationPassed,
        result:
          verificationPassed && observedHeading === EXPECTED_HEADING ? "passed" : "failed",
      });
    }

    if (isTerminal(current?.status)) {
      const files = await call({
        label: "List terminal task files",
        auth,
        method: "GET",
        path: `/tasks/${encodeURIComponent(taskId)}/files`,
      });
      files.expected = "200 with the task file listing after terminal state.";
      files.result =
        files.response?.status === 200 && isFileListResponse(files.response.body)
          ? "passed"
          : "failed";
      evidence.tests.push(files);

      const cancel = await call({
        label: "Cancel after terminal state",
        auth,
        method: "POST",
        path: `/tasks/${encodeURIComponent(taskId)}/cancel`,
      });
      cancel.expected = "The documented terminal task remains unchanged; no active task is cancelled by this test.";
      cancel.result =
        cancel.response?.status >= 200 &&
        cancel.response?.status < 300 &&
        cancel.response.body?.id === taskId &&
        cancel.response.body?.status === current?.status
          ? "passed"
          : "failed";
      evidence.tests.push(cancel);

      const notFound = await call({
        label: "Nonexistent-task negative case",
        auth,
        method: "GET",
        path: `/tasks/${encodeURIComponent(missingIdFor(taskId))}`,
      });
      notFound.expected = "404 not_found_error for a plausible but nonexistent task ID.";
      notFound.result =
        notFound.response?.status === 404 &&
        notFound.response.body?.error?.code === "not_found_error"
          ? "passed"
          : "failed";
      evidence.tests.push(notFound);
    }
  } else {
    evidence.tests.push({
      label: "Task lifecycle and follow-up tests",
      result: "not run",
      reason: "No task lifecycle request was attempted because task creation did not return an ID.",
    });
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
