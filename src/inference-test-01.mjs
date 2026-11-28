

import { MossInference } from "@moss-js/moss";
import { performance } from "node:perf_hooks";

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

  const result = {
    test: "inference-test-01",
    status: response.status,
    model: response.model,
    responseId: response.id,
    requestId: response.requestId ?? null,
    latencyMs,
    usage: response.usage,
    output: response.output_text,
    error: response.error
  };

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error("Inference request failed:");
  console.error(error);
  process.exitCode = 1;
}
