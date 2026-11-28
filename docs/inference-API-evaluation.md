
# Moss Inference API Evaluation

I used the Moss Node.js SDK to test the Inference API. I tried four different cases to understand how it handles normal requests, JSON responses, invalid model names and streaming.

### What I liked

- Setting up the SDK was simple. I installed `@moss-js/moss` and connected it using my project credentials.

- The `responses.create()` method was straightforward to use for sending prompts.

- I was able to get a JSON response by using `text.format`.

- Streaming also worked. Instead of receiving the complete response at once, I received it in multiple chunks.

- I liked that the response included details like the model name, request ID, status and token usage.

- When I tried an invalid model name, the API returned an error explaining that the model was not available.

### What I didn't like

- I found that the documentation could have more practical examples for Node.js developers.

- I had to inspect the SDK types to understand how to collect the final response after streaming.

- More examples of handling different API errors would be helpful.

### Tests I performed

**1. Normal text request**

I asked the model to explain how to remove duplicate values from a JavaScript array. It suggested using `Set` and returned the expected result.

Result: Successful  
Latency: 2,079 ms  
Total tokens: 270

**2. JSON response**

I asked the API to return a JSON object containing a name, skills and years of experience. It returned the response in JSON format.

Result: Successful  
Latency: 1,171 ms  
Total tokens: 167

**3. Invalid model name**

I intentionally sent a request using a model name that does not exist. The API rejected the request and returned an `InferenceError`. It also provided the error type, code and a message suggesting valid model names.

Result: Expected error received  
Error type: `invalid_request_error`  
Error code: `INVALID_ARGUMENT`  
Latency: 1,024 ms

**4. Streaming response**

I asked the model to provide three points explaining why API error handling is important. The response arrived in multiple chunks, and I collected the final response using `finalResponse()`.

Result: Successful  
Time to first text chunk: 500 ms  
Total time: 1,325 ms  
Chunks received: 50  
Total tokens: 204

### What I think could be better

I would like to see more examples in the documentation for streaming, error handling and JSON responses. It would also help if the SDK documentation explained the available error types and how to handle them.

### Overall experience

My experience with the Inference API was good. I was able to run all four tests successfully, including the invalid model test, where I received the expected error. I also found streaming useful because I could receive the response while it was being generated.

I have only tested a few basic scenarios, so I haven't tested how the API behaves under heavy traffic or with a large number of requests.