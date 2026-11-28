

import { MossInference } from "@moss-js/moss";
import { performance } from "node:perf_hooks";

const client = new MossInference(
  process.env.MOSS_PROJECT_ID,
  process.env.MOSS_PROJECT_KEY
);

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

  console.log(JSON.stringify({
    test: "inference-test-04",
    outcome: "stream_completed",
    status: response.status,
    model: response.model,
    responseId: response.id,
    requestId: stream.requestId ?? response.requestId ?? null,
    firstChunkMs,
    totalLatencyMs: Math.round(performance.now() - start),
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
