
# Moss Work Sample

This repository contains my work for the Moss Software Engineering work-sample assignment.

I explored the Moss portal, tested the Inference API using the Node.js SDK, and worked with the Tasks dashboard to understand how its browser automation works.

The repository includes my evaluation notes, test scripts, recorded results, and the steps needed to run the Inference API tests.

## Project Structure

```text
moss-work-sample/
├── docs/
│   ├── portal-evaluation.md
│   ├── inference-API-evaluation.md
│   └── tasks-API-evaluation.md
├── logs/
│   ├── inference-results.json
│   └── tasks-results.json
├── src/
│   ├── inference-test-01.mjs
│   ├── inference-test-02.mjs
│   ├── inference-test-03.mjs
│   └── inference-test-04.mjs
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## What I tested

### 1. Moss Portal

I explored the dashboard, Playground, Models, and Indexes sections. I also created a sample index and tested it with different search queries.

My observations are in `docs/portal-evaluation.md`.

### 2. Inference API

I used the `@moss-js/moss` package with Node.js and performed four tests:

- Basic text generation
- Structured JSON response
- Invalid model name and error handling
- Streaming response

The scripts are in the `src/` folder, and the recorded results are in `logs/inference-results.json`.

### 3. Tasks

I explored the Tasks dashboard and performed four browser automation experiments:

- Testing incomplete task instructions
- Searching the web and researching the official Node.js website
- Adding and removing elements on a webpage
- Testing navigation to an invalid website

The task results and observations are available in `logs/tasks-results.json`.

## Running the Inference Tests

**Requirements:** Node.js and npm.

**1. Clone the repository**

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd moss-work-sample
```

**2. Install the dependencies**

```bash
npm install
```

**3. Set up your credentials**

Create a `.env` file in the root directory and add your Moss project credentials:

```env
MOSS_PROJECT_ID=your_project_id
MOSS_PROJECT_KEY=your_project_key
```

**4. Run the tests**

Run each test separately:

```bash
node --env-file=.env src/inference-test-01.mjs
node --env-file=.env src/inference-test-02.mjs
node --env-file=.env src/inference-test-03.mjs
node --env-file=.env src/inference-test-04.mjs
```

Test 03 intentionally uses an invalid model name to check how the API handles an invalid request.

## Evaluation Notes

The `docs/` folder contains my observations and feedback for all three parts of the assignment.

The `logs/` folder contains the recorded results from the tests and experiments.

All credentials are kept locally and should not be committed to this repository.