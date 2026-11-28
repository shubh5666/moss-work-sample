
# Moss Work Sample

This repository contains my work for the Moss Software Engineering work-sample assignment.

I explored the Moss Portal, tested the Inference API using the Node.js SDK, and evaluated browser automation through the Tasks dashboard.

## Project Structure

```text
moss-work-sample/
├── docs/
│   ├── evaluation.md
│   ├── inference-api-evaluation.md
│   ├── portal-evaluation.md
│   └── tasks-dashboard-evaluation.md
├── logs/
│   ├── inference-results.json
│   └── tasks-results.json
├── src/
│   ├── inference-test-01.mjs
│   ├── inference-test-02.mjs
│   ├── inference-test-03.mjs
│   └── inference-test-04.mjs
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Work Completed

**1. Portal Evaluation**
- Explored the Dashboard, Playground, Models, and Indexes.
- Created a sample index and tested search queries.

**2. Inference API**
- Text generation
- Structured JSON responses
- Invalid model handling
- Streaming responses

**3. Tasks Dashboard**
- Tested incomplete instructions.
- Performed website research.
- Tested browser interactions.
- Checked website navigation failure handling.

## Setup

Requirements: Node.js 22 or later and npm.

```bash
git clone https://github.com/shubh5666/moss-work-sample.git
cd moss-work-sample
npm install
```

Create a `.env` file in the project root:

```env
MOSS_PROJECT_ID=your_project_id
MOSS_PROJECT_KEY=your_project_key
```

## Running the Tests

Run each Inference API test separately:

```bash
node --env-file=.env src/inference-test-01.mjs
node --env-file=.env src/inference-test-02.mjs
node --env-file=.env src/inference-test-03.mjs
node --env-file=.env src/inference-test-04.mjs
```

Note: The Tasks experiments were performed through the Moss Portal dashboard.