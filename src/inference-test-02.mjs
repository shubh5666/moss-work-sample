

import { MossInference } from "@moss-js/moss";
import { performance } from "node:perf_hooks";

const client = new MossInference(
  process.env.MOSS_PROJECT_ID,
  process.env.MOSS_PROJECT_KEY
);

const start = performance.now();

try {
  const response = await client.responses.create({
    input: "Return a JSON object with three fields: name (string), skills (array of strings), and experience_years (number). Use name Alex, skills JavaScript and Node.js, and experience_years 2.",
    stream: false,
    retrieve: false,
    cache: false,
    max_output_tokens: 150,
    text: {
      format: {
        type: "json_object"
      }
    }
  });

  console.log(JSON.stringify({
    test: "inference-test-02",
    status: response.status,
    model: response.model,
    requestId: response.requestId ?? null,
    latencyMs: Math.round(performance.now() - start),
    usage: response.usage,
    output: response.output_text,
    error: response.error
  }, null, 2));

} catch (error) {
  console.error("Test failed:", error);
  process.exitCode = 1;
}
