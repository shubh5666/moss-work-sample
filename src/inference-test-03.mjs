

import { MossInference } from "@moss-js/moss";
import { performance } from "node:perf_hooks";

const client = new MossInference(
  process.env.MOSS_PROJECT_ID,
  process.env.MOSS_PROJECT_KEY
);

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
    outcome: "request_returned",
    status: response.status,
    model: response.model,
    requestId: response.requestId ?? null,
    latencyMs: Math.round(performance.now() - start),
    error: response.error,
    output: response.output_text
  }, null, 2));

} catch (error) {
  console.log(JSON.stringify({
    test: "inference-test-03",
    outcome: "exception_thrown",
    errorName: error.name,
    errorMessage: error.message,
    errorType: error.type ?? null,
    errorCode: error.code ?? null,
    requestId: error.requestId ?? null,
    latencyMs: Math.round(performance.now() - start)
  }, null, 2));
}
