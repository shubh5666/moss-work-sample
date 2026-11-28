
# Moss Tasks Dashboard Evaluation

I tested the Tasks dashboard with four scenarios: incomplete instructions, website research, browser interaction, and website navigation failure.

## What I Liked
- Tasks can be created using simple English instructions.
- Moss completed the Node.js research and browser interaction tests successfully.
- The dashboard provides useful details such as execution time, cost, token usage, screenshots, and recordings.
- Moss reported the website navigation error instead of claiming the task was successful.

## What Could Be Improved
- A task could show as "Succeeded" even when the requested goal was not achieved.
- It was unclear whether changes to time and spending limits had been applied.
- Some recording captions displayed Markdown symbols instead of proper formatting.

## Tests and Results

### 1. Incomplete Instructions
Submitted a task without a clear goal. Moss asked for more specific instructions.

Result: Execution completed, but the goal was not achieved.  
Cost: $0.033

### 2. Node.js Website Research
Asked Moss to find the latest Node.js LTS version, explain its purpose, and mention two features.

Result: Successful  
Time: 37 seconds  
Cost: $0.067

### 3. Browser Interaction
Asked Moss to add two elements on a practice website, delete one, and verify that one remained.

Result: Successful  
Time: 29 seconds  
Cost: $0.061

### 4. Website Navigation Failure
Tested navigation to an invalid website. The browser returned `ERR_SOCKS_CONNECTION_FAILED`, and Moss reported the issue correctly.

Result: Navigation failed; error reported correctly  
Time: 27 seconds  
Cost: $0.059

## Overall Experience

The Tasks dashboard was easy to use, and I liked creating browser tasks with plain-English instructions. The research and interaction tests worked well. These experiments covered basic scenarios, and I have not tested complex or long-running tasks.