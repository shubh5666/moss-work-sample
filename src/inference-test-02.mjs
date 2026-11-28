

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

  const latencyMs = Math.round(performance.now() - start);

  assert.ok(response.output_text, "Response output is empty");

  const parsedOutput = JSON.parse(response.output_text);

  assert.equal(typeof parsedOutput.name, "string");
  assert.ok(Array.isArray(parsedOutput.skills));
  assert.ok(parsedOutput.skills.every(skill => typeof skill === "string"));
  assert.equal(typeof parsedOutput.experience_years, "number");

  assert.equal(parsedOutput.name, "Alex");
  assert.ok(parsedOutput.skills.includes("JavaScript"));
  assert.ok(parsedOutput.skills.includes("Node.js"));
  assert.equal(parsedOutput.experience_years, 2);

  console.log(JSON.stringify({
    test: "inference-test-02",
    outcome: "passed",
    status: response.status,
    model: response.model,
    requestId: response.requestId ?? null,
    latencyMs,
    usage: response.usage,
    output: parsedOutput,
    error: response.error
  }, null, 2));

} catch (error) {
  console.error("Structured JSON test failed:");
  console.error(error);
  process.exitCode = 1;
}
