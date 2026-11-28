

import { MossInference } from "@moss-js/moss";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";

const projectId = process.env.MOSS_PROJECT_ID;
const projectKey = process.env.MOSS_PROJECT_KEY;

if (!projectId || !projectKey) {
  throw new Error("Missing Moss project credentials in .env");
}

const client = new MossInference(projectId, projectKey);

const start = performance.now();
let firstChunkMs = null;
let chunkCount = 0;
let output = "";

try {
  const stream = await client.responses.create({
    input: "Explain in three short bullet points why API error handling is important.",
    stream: true,
    retrieve: false,
    cache: false,
    max_output_tokens: 120
  });

  for await (const event of stream) {
    if (event.type === "response.output_text.delta") {
      if (firstChunkMs === null) {
        firstChunkMs = Math.round(performance.now() - start);
      }

      chunkCount++;
      output += event.delta ?? "";
    }
  }

  const response = await stream.finalResponse();
  const totalLatencyMs = Math.round(performance.now() - start);

  assert.ok(response, "Final response is missing");
  assert.ok(output.trim().length > 0, "Streaming output is empty");
  assert.ok(chunkCount > 0, "No text chunks were received");

  const bulletPoints = output.match(/^\s*(?:[-*•]|\d+[.)])\s+.+$/gm) ?? [];

  assert.equal(
    bulletPoints.length,
    3,
    `Expected 3 bullet points, received ${bulletPoints.length}`
  );

  console.log(JSON.stringify({
    test: "inference-test-04",
    outcome: "passed",
    status: response.status,
    model: response.model,
    responseId: response.id,
    requestId: stream.requestId ?? response.requestId ?? null,
    firstChunkMs,
    totalLatencyMs,
    chunkCount,
    usage: response.usage,
    output,
    error: response.error
  }, null, 2));

} catch (error) {
  console.error("Streaming test failed:", {
    name: error.name,
    message: error.message,
    type: error.type ?? null,
    code: error.code ?? null,
    requestId: error.requestId ?? null
  });

  process.exitCode = 1;
}
