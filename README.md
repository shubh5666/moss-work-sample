# Moss Engineering Work Sample

This is the repository I prepared for the Moss engineering work sample. I used the product in the same order as the assignment: portal review, Inference API testing, and Tasks API testing.

I kept the test harnesses small and saved the useful request and response details in `evidence/`. The project credentials stay in a local `.env` file and are not part of the repository.

## Overview

My aim was to check both the developer experience and the API behavior. I read the relevant Moss documentation before making authenticated requests, then compared the documented behavior with the responses I received.

The final written evaluation is available in:

- [Markdown](deliverables/Moss_Inference_Evaluation.md)
- [PDF](deliverables/Moss_Inference_Evaluation.pdf)

## Assignment scope

### Portal evaluation

The authenticated Home observations are based on a screenshot supplied for the assignment, not a browser-session log. The page separates Build, Observe, and Manage, and presents Inference and Retrieval as separate starting points. It also shows Configure, Playground, Models, Indexes, Tasks, Analytics, Logs & Traces, API keys, Usage, and Settings.

The main issue I noticed was that the first step is not very obvious. I would add a copyable first request, make the onboarding steps link directly to their actions, and show current usage near the Inference entry point.

The Home view shows `3 of 5 done`, `60%`, and a “Build an agent” card marked “Coming soon.” I did not claim direct navigation, Playground use, API-key creation, Usage navigation, or trace inspection from this screenshot.

I also checked the public Inference route with an unauthenticated `HEAD` request. It redirected to login and did not use credits. The supplied Usage snapshot showed `$7.62` for the account’s Nov 25-Dec 2, 2026 cycle; this is aggregate account data, not a per-request bill.

### Inference API testing

I used the documented API base URL and tested:

- `GET /models` with the project credentials;
- a non-streaming `moss/fastlane-1` chat completion;
- an invalid `tools: {}` request; and
- a small usage-capture request.

The repository also contains three successful long-context records, one failed long-context transport attempt, and one failed premium transport attempt. The failures have no HTTP status or usage metadata and are not presented as successful tests.

### Tasks API testing

I created a browser task against `https://httpbin.org/html`, where I had checked the expected H1 before starting the task. I then polled the task, checked its structured output, listed its files, requested cancellation after it finished, and checked a derived nonexistent task ID.

There is also a higher-effort documentation audit in `evidence/tasks/advanced-audit-results.json`. The browser task itself was real; the recommendations inside its output are documentation review, not additional live API tests.

## Project structure

```text
Moss/
|-- README.md
|-- package.json
|-- requirements.txt
|-- .env.example
|-- scripts/
|   |-- check-portal-access.mjs
|   |-- run-inference-tests.mjs
|   |-- run-long-context-audit.mjs
|   |-- run-premium-inference-audit.mjs
|   |-- run-tasks-tests.mjs
|   |-- scan-secrets.mjs
|   `-- build-one-pager.py
|-- evidence/
|   |-- portal/
|   |-- inference/
|   `-- tasks/
`-- deliverables/
    |-- Moss_Inference_Evaluation.md
    `-- Moss_Inference_Evaluation.pdf
```

The files I expect a reviewer to open first are:

- `package.json` for the available commands;
- `.env.example` for the required variable names;
- `scripts/run-inference-tests.mjs` for the basic Inference test;
- `scripts/run-tasks-tests.mjs` for the bounded Tasks test;
- `evidence/inference/real-test-results.json` and `usage-capture.json` for the basic Inference results; and
- `evidence/tasks/verified-h1-results.json` for the verified Tasks lifecycle.

## Technology stack

- Node.js 22 or newer;
- JavaScript ES modules with the built-in `fetch` API;
- Python 3 and ReportLab for the PDF; and
- Git.

There are no npm packages in `package.json`. The only Python dependency is `reportlab==5.1.2`.

## Prerequisites

You need:

- Node.js `>=22`;
- network access to Moss;
- a Moss project ID and project key for authenticated tests; and
- Python 3 only if you want to rebuild the PDF.

## Installation and setup

1. Create the local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Add the credentials to `.env`:

   ```dotenv
   MOSS_PROJECT_ID=your_project_id
   MOSS_PROJECT_KEY=your_project_key
   ```

3. To rebuild the PDF, install the Python dependency:

   ```powershell
   python -m pip install -r requirements.txt
   ```

No `npm install` is required for the current Node.js scripts.

## Environment configuration

The scripts check process environment variables first and then read `.env` from the project root. The two names they expect are:

- `MOSS_PROJECT_ID`
- `MOSS_PROJECT_KEY`

`.env` is ignored by Git. Do not paste these values into the README, an issue, or an evidence file.

## Running the tests

The commands below match the scripts in `package.json`. Commands containing `--execute` make real requests and may spend Moss credits.

The scripts intentionally do not retry transport failures automatically. This keeps a timeout from silently creating duplicate paid requests; failed attempts are saved in the evidence when an output path is provided.

### Portal access check

This is an unauthenticated request and does not call a model:

```powershell
npm run portal:access -- --out evidence/portal/entry-access.json
```

### Inference API

```powershell
npm run inference:test -- --execute --out evidence/inference/real-test-results.json
```

The smaller usage-capture version is:

```powershell
npm run inference:test -- --execute --usage-capture --out evidence/inference/usage-capture.json
```

The supporting long-context audits are separate and more expensive. They are not needed for the basic test:

```powershell
npm run inference:long-context-audit -- --execute --out evidence/inference/long-context-audit-results.json
npm run inference:premium-audit -- --execute --out evidence/inference/premium-audit-results.json
```

### Tasks API

The default script uses a 60-second runtime limit and a `$0.05` maximum-cost setting:

```powershell
npm run tasks:test -- --execute --out evidence/tasks/verified-h1-results.json
```

### Secret scan

```powershell
npm run secrets:scan
```

### Rebuild the PDF

```powershell
python scripts/build-one-pager.py
```

## Test results and evidence

### Portal

- The public route returned `307 Temporary Redirect` to login.
- The authenticated Home-screen observations came from supplied portal content; direct navigation and trace inspection were not performed.
- The Usage page showed `$7.62` total accumulated cycle cost for Nov 25-Dec 2, 2026. This is an account-level total, not a per-request bill.

### Inference API

- `GET /models` returned `200 OK` in 826.05 ms.
- The capped chat completion returned `200 OK` in 1782.58 ms.
- Invalid `tools` input returned `400 Bad Request` with `tools must be a list`.
- The usage-capture request returned `MOSS_OK` with 97 total tokens in 665.2 ms.

The JSON files contain the detailed request and response records. The folder also contains the three successful long-context records, one failed long-context transport attempt, and one failed premium transport attempt. Both failures were real requests with no HTTP status or usage metadata; neither is presented as a successful test. The long-context cost figure is a simplified regular input/output estimate because the responses also contain cache-write usage fields.

### Tasks API

- The verified task moved from `queued` to `running` to `completed` in 14.685 seconds.
- It returned `Herman Melville - Moby-Dick` and passed schema verification.
- The files endpoint returned `200`.
- Cancellation after completion returned `200` without changing the task.
- A nonexistent task ID returned `404 not_found_error`.
- The first `example.com` run returned an empty heading because that page had no H1. I treated this as a mistake in the test target, not as a Moss bug.

## Evidence notes

The JSON files are the detailed request and response records. The summaries below keep the important interpretation notes in one place.

### Inference evidence

- The usage-capture request returned `MOSS_OK` with 93 prompt tokens and 4 completion tokens, for 97 total. Its simplified token estimate was `$0.00003025`.
- The three successful long-context calls took 88.223 s, 109.723 s, and 108.484 s. Together they reported 206,895 prompt tokens and 16,565 completion tokens. The `$2.89720` figure applies regular input/output rates only; the responses also contain `cache_write_tokens`, so it is not a complete invoice reconciliation.
- `long-context-audit-4-results.json` and `premium-audit-results.json` record real requests that ended locally with `fetch failed`. Neither returned an HTTP status or usage metadata, so neither is counted as a successful test or assigned a request-level charge.
- The first `real-test-results.json` artifact redacted fields containing `tokens` because of an over-broad redaction rule. It remains valid for statuses, timings, request IDs, outputs, and validation errors, but it is not used for token or cost claims. The later usage-capture artifact was generated after that rule was corrected.

### Tasks evidence

- The verified H1 task completed in 14.685 s and reported `$0.004900` (`$0.004567` model cost and `$0.000333` browser cost), with schema verification passed.
- The earlier `example.com` task returned an empty heading because the page had no H1. This was a test-target mistake, not a Moss defect; the follow-up used `https://httpbin.org/html` after checking its H1.
- The advanced audit completed with 19 model calls and reported `$0.324493`. Its output is a documentation review, not proof that the proposed follow-up tests were executed.
- That documentation review highlighted three integration risks to verify in a future client: model-specific context limits, unclear pricing mappings for task presets, and separate Control Plane versus Inference authentication.
- Files were listed but not downloaded. Active-task cancellation, idempotency replay, and file expiry were not tested because they would add risk or cost.

### Portal evidence limits

The authenticated Home and Usage observations were supplied portal content. They support the visible product observations and the aggregate `$7.62` cycle total, but they do not prove that every line item came from one local script or that unobserved portal actions were performed.

The supplied Usage transcription breaks that total into `$6.93` for Inference tokens, `$0.69` for 11 browser tasks, and `$0.02` for cloud browser traffic. Its model table shows `openai/gpt-6-astra` at `$6.91`; these figures remain account-level observations rather than per-request billing.

## Evaluation documentation

- [One-page evaluation](deliverables/Moss_Inference_Evaluation.md)
- [PDF evaluation](deliverables/Moss_Inference_Evaluation.pdf)

## Current project status

Completed:

- portal review for the supplied authenticated Home-screen scope;
- real Inference API tests;
- real Tasks API tests;
- sanitized evidence and reproduction scripts;
- one-page evaluation in Markdown and PDF; and
- secret scan.

Not tested in this work sample:

- streaming responses;
- retrieval against a project index;
- cancellation while a task is still running; and
- tool execution or MCP behavior.

The repository is ready to publish locally. After publishing it, add the final GitHub URL to the evaluation before sending the work sample.

Before sending it, rerun `npm run secrets:scan`, regenerate the PDF after adding the URL, and confirm the repository contains no `.env` file.
