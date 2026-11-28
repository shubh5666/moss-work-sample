

import { MossInference } from "@moss-js/moss";
import { performance } from "node:perf_hooks";

const projectId = process.env.MOSS_PROJECT_ID;
const projectKey = process.env.MOSS_PROJECT_KEY;

if (!projectId || !projectKey) {
  throw new Error("Missing Moss project credentials in .env");
}

const client = new MossInference(projectId, projectKey);

const start = performance.now();

try {
  const response = await client.responses.create({
    model: "moss/this-model-does-not-exist",
    input: "Reply with the word hello.",
    stream: false,
    retrieve: false,
    cache: false,
    max_output_tokens: 30
  });

  console.log(JSON.stringify({
    test: "inference-test-03",
    outcome: "unexpected_success",
    status: response.status,
    model: response.model,
    requestId: response.requestId ?? null,
    latencyMs: Math.round(performance.now() - start),
    error: response.error,
    output: response.output_text
  }, null, 2));

  console.error("Test failed: The invalid model request unexpectedly returned a response.");
  process.exitCode = 1;

} catch (error) {
  const latencyMs = Math.round(performance.now() - start);

  const expectedError =
    error.type === "invalid_request_error" &&
    error.code === "INVALID_ARGUMENT";

  console.log(JSON.stringify({
    test: "inference-test-03",
    outcome: expectedError ? "passed" : "unexpected_error",
    errorName: error.name,
    errorMessage: error.message,
    errorType: error.type ?? null,
    errorCode: error.code ?? null,
    requestId: error.requestId ?? null,
    latencyMs
  }, null, 2));

  if (!expectedError) {
    console.error("Test failed: Received an unexpected error.");
    process.exitCode = 1;
  }
}
