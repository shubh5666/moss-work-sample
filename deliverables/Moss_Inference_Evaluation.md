# Moss Inference Work Sample

Hello team,

I used the portal evidence supplied for the assignment and ran real Inference and Tasks API requests with my Moss credits. I kept the scripts and sanitized request/response records in the repository.

## Portal

**What I liked:** I liked that the Home page separates Build, Observe, and Manage. Showing Inference and Retrieval as separate starting points made the first product choice easier to understand.

**What I did not like:** I could not tell what to do next from the `3 of 5 done` indicator. The first-call path and current credit usage were also not obvious, and the "Build an agent" card was still marked "Coming soon."

**What I would improve after joining:** I would add a copyable first request, make the onboarding steps directly actionable, show a small usage indicator, and replace the unavailable card with a preview or waitlist.

## Inference API

**What I tested:** I checked model discovery, a capped non-streaming `moss/fastlane-1` completion, and invalid `tools` input. A small usage-capture request returned `MOSS_OK` with 97 total tokens. I also ran three long-context `openai/gpt-6-astra` reviews over sanitized evidence. One premium long-form request ended with a client-side fetch failure (`fetch failed`) after about five minutes, without an HTTP status or usage metadata, so I do not count it as a successful test.

**What I liked:** I liked the OpenAI-compatible shape, concrete model IDs, usage counters, and Moss request IDs. They made the integration straightforward to inspect.

**What I did not like:** A client-side timeout can hide the fact that an upstream request may still be processed and billed. I also did not get a simple dollar amount for each request.

**What I would improve after joining:** I would return a server-calculated per-request cost, include the invalid field and expected type in validation errors, document timeout behavior more clearly, and report cache-write usage separately for long requests.

## Tasks API

**What I tested:** I created a real browser task, followed it from `queued` to `running` to `completed`, checked schema validation, listed files, tested terminal cancellation, and checked a nonexistent task ID. I also ran one larger browser task for a documentation audit; its recommendations were documentation review, not additional live API tests.

**What I liked:** I liked that the lifecycle was easy to follow. The response also included useful result, validation, cost, model-call, browser-time, and file information.

**What I did not like:** A schema can pass while an answer is empty or not useful enough for the goal. Polling also gives little explanation for a long-running task.

**Where I broke it:** My first target was `example.com`, but that page had no H1, so the task returned an empty heading. I treated this as a mistake in my test target, not as a Moss defect, and used `https://httpbin.org/html` for the follow-up.

**What I would improve after joining:** I would add examples showing how to check whether the returned content is correct and explain why a task is taking longer while it is running, and explain more clearly that the configured cap applies to the model budget, not necessarily the full final cost.

**Actual results:** The verified H1 task completed in 14.685 seconds, returned `Herman Melville - Moby-Dick`, and reported `$0.004900`. The larger audit completed with 19 model calls and reported `$0.324493`. The authenticated Usage page supplied for this work sample showed `$7.62` in aggregate cycle cost; I am not attributing that account-level total to these individual requests.

Thanks,

Shubham Chauhan
