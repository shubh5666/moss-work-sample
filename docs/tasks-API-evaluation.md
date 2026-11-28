
# Moss Tasks API Evaluation

I explored the Tasks section to understand how Moss handles browser automation. I tried four different cases to see how it handles incomplete instructions, website research, browser interactions and navigation failures.

### What I liked

- I liked that I could give instructions in normal English instead of writing browser automation code myself.

- Moss was able to search for information, open the official Node.js website and return the information I requested.

- I also tested a page where Moss had to click buttons multiple times. It added two elements, deleted one and correctly checked that one remained.

- The task details page showed useful information like execution time, spending, token usage, screenshots and browser recordings.

- When a website could not be reached, Moss reported the browser error instead of making up information.

### What I didn't like

- In the first task, I noticed that Moss could finish execution even when the actual goal was not completed.

- The dashboard displayed "Succeeded" even when the requested goal was not achieved.

- I tried changing the time and spending limits, but the task details still showed the default limits. I wasn't sure whether my changes had been applied.

- The recording captions sometimes displayed Markdown symbols instead of properly formatted text.

### Tests I performed

**1. Incomplete instructions**

I created a task without providing a proper goal. Instead of performing an actual action, Moss asked me to provide clear instructions about what I wanted it to do.

Result: The task execution completed, but the actual goal was not achieved.

Cost: $0.033


**2. Node.js website research**

I asked Moss to find the latest LTS version of Node.js, explain its purpose and mention two features from the official website. It searched the web, opened the Node.js website and returned the requested information with a source URL.

Result: Successful

Execution time: 37 seconds

Cost: $0.067


**3. Browser interaction**

I used the Add/Remove Elements practice website. I asked Moss to add two elements, check that two Delete buttons appeared, delete one and verify that one remained.

It performed all these actions in the correct order.

Result: Successful

Execution time: 29 seconds

Cost: $0.061


**4. Website navigation failure**

I asked Moss to open a deliberately invalid website. The browser returned `ERR_SOCKS_CONNECTION_FAILED`. Moss reported that the website could not be opened and did not claim that it had accessed the website successfully.

Result: Navigation failed, but the error was reported correctly.

Execution time: 27 seconds

Cost: $0.059

### What I think could be better

I think the dashboard should distinguish between successful task execution and successful completion of the actual goal. It would also be helpful to show clearly which time and spending limits are applied before a task starts.

The browser recordings and screenshots are useful, but showing clearer evidence for each action would make it easier to understand what the agent actually did.

### Overall experience

My experience with the Tasks API was good. I found it interesting that I could give instructions in normal English and let Moss perform browser actions. The website research and button interaction tests worked as expected. I also liked that it reported the navigation error instead of inventing a result.

I have tested only a few scenarios, so I haven't tested how it behaves with more complex websites or longer-running tasks.