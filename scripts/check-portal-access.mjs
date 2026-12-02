import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const defaultUrl = "https://portal.usemoss.dev/inference";
const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const outFile = outIndex >= 0 ? args[outIndex + 1] : "evidence/portal/entry-access.json";

if (outIndex >= 0 && !outFile) {
  throw new Error("--out requires a path");
}

const startedAt = new Date().toISOString();
const started = performance.now();
let record;

try {
  const response = await fetch(defaultUrl, {
    method: "HEAD",
    redirect: "manual",
    signal: AbortSignal.timeout(20_000),
  });

  const safeHeaders = {};
  for (const name of ["content-type", "location", "server", "x-vercel-id", "cache-control"]) {
    const value = response.headers.get(name);
    if (value) safeHeaders[name] = value;
  }

  record = {
    classification: "REAL TESTED",
    test: "Public portal entry access",
    request: {
      method: "HEAD",
      url: defaultUrl,
      authentication: "none",
      redirectMode: "manual",
    },
    response: {
      status: response.status,
      statusText: response.statusText,
      headers: safeHeaders,
    },
    timing: {
      startedAt,
      elapsedMs: Math.round((performance.now() - started) * 100) / 100,
    },
    result:
      response.status >= 300 && response.status < 400
        ? "Login is required before the /inference route can be evaluated."
        : "Unexpected response; inspect it before drawing a conclusion.",
    redaction: "Sensitive headers and the response body were omitted.",
  };
} catch (error) {
  record = {
    classification: "REAL TESTED",
    test: "Public portal entry access",
    request: {
      method: "HEAD",
      url: defaultUrl,
      authentication: "none",
      redirectMode: "manual",
    },
    timing: {
      startedAt,
      elapsedMs: Math.round((performance.now() - started) * 100) / 100,
    },
    error: {
      name: error?.name ?? "Error",
      message: error?.message ?? String(error),
    },
    result: "The network request did not complete, so no portal behavior was inferred.",
    redaction: "Sensitive headers and the response body were omitted.",
  };
}

const absoluteOutFile = resolve(outFile);
await mkdir(dirname(absoluteOutFile), { recursive: true });
await writeFile(absoluteOutFile, `${JSON.stringify(record, null, 2)}\n`, "utf8");
console.log(JSON.stringify(record, null, 2));

if (record.error) process.exitCode = 1;
