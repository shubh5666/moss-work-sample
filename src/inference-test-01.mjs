

import { MossInference } from "@moss-js/moss";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";

const projectId = process.env.MOSS_PROJECT_ID;
const projectKey = process.env.MOSS_PROJECT_KEY;

if (!projectId || !projectKey) {
  throw new Error("Missing Moss project credentials in .env");
}

const client = new MossInference(projectId, projectKey);

const prompt = `
Return only valid JSON with these fields:
{
  "task": "array_duplicate_removal",
  "approach": "short explanation",
  "time_complexity": "complexity",
  "space_complexity": "complexity",
  "result": [1, 2, 3, 4]
}

For the input array [1, 2, 2, 3, 1, 4, 3],
remove duplicates while preserving the original order.
`;

const start = performance.now();

try {
  const response = await client.responses.create({
    input: prompt,
    stream: false,
    retrieve: false,
    cache: false,
    max_output_tokens: 200
  });

  const latencyMs = Math.round(performance.now() - start);

  assert.ok(response.output_text, "Response output is empty");

  const parsedOutput = JSON.parse(response.output_text);

  assert.equal(parsedOutput.task, "array_duplicate_removal");
  assert.equal(typeof parsedOutput.approach, "string");
  assert.equal(typeof parsedOutput.time_complexity, "string");
  assert.equal(typeof parsedOutput.space_complexity, "string");
  assert.deepEqual(parsedOutput.result, [1, 2, 3, 4]);

  console.log(JSON.stringify({
    test: "inference-test-01",
    outcome: "passed",
    status: response.status,
    model: response.model,
    responseId: response.id,
    requestId: response.requestId ?? null,
    latencyMs,
    usage: response.usage,
    output: parsedOutput,
    error: response.error
  }, null, 2));

} catch (error) {
  console.error("Inference test failed:");
  console.error(error);
  process.exitCode = 1;
}
