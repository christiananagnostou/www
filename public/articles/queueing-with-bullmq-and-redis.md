---
title: 'Updating 2 Million Users with BullMQ and Redis'
dateCreated: 'Oct 06, 2023'
lastUpdated: 'Dec 12, 2026'
summary: 'At 120 updates a minute, my script was going to take almost 12 days. Here’s how I split the work up and kept track of what failed.'
coverImg: '/img/articles/queueing-with-bullmq-and-redis/cover-image.webp'
hidden: false
categories: 'backend'
---

I had to update some data for 2 million users. The API would give me 250 users at a time, and for each one I had to make another request to actually update them.

So I wrote a loop. Fetch a page, update each user, grab the next page. It worked great until I did the math.

At about 120 updates a minute, I was looking at **278 hours**. Almost 12 days of leaving my Mac running. Yikes.

## What was my computer doing for 12 days?

Mostly waiting. While the API was updating one user, there was absolutely no reason I couldn’t send it the next one.

I could’ve wrapped all 250 requests in `Promise.all()`, but the API had a rate limit. And if the script died on page 4,000, I’d still have to figure out which of those 250 requests went through.

That’s where [BullMQ](https://docs.bullmq.io/) came in. I gave each user their own job in Redis. Now I could control how many updates were in flight and, more importantly, see which ones I needed to come back to.

## One job per user

Here’s how I’d write it today. I tested this version with Node 26 and Redis running locally on port 6379. Install BullMQ and the Redis client with `npm install bullmq@6 ioredis@6`.

Set `API_ORIGIN` in both terminals to the address of your test API, e.g. `http://localhost:3000`. You’ll need to adapt two endpoints:

- `GET /users?page=0` returns a list of users and the next page number. On the last page, `nextPage` is `null`.
- `POST /users/:id/update` returns `{ "success": true }` when the update goes through.

Both scripts use the same Redis connection settings and queue name. Save this as `config.mts`:

```ts
export const connection = { host: '127.0.0.1', port: 6379 }
export const queueName = 'user-updates'

if (!process.env.API_ORIGIN) throw new Error('Set API_ORIGIN first')
export const origin = new URL(process.env.API_ORIGIN)
```

The first script, `enqueue.mts`, makes 8,000 requests to get through all 2 million users. Since I already have a page of users sitting in memory, I can [add the whole page at once](https://docs.bullmq.io/guide/queues/adding-bulks). Each job only needs an ID.

```ts
import { Queue } from 'bullmq'
import { connection, origin, queueName } from './config.mts'

type Page = { users: { id: string }[]; nextPage: number | null }
const queue = new Queue(queueName, { connection })

try {
  let page: number | null = 0
  while (page !== null) {
    const response = await fetch(new URL(`/users?page=${page}`, origin))
    if (!response.ok) throw new Error(`Page ${page}: HTTP ${response.status}`)

    const data: Page = await response.json()
    await queue.addBulk(
      data.users.map(({ id }) => ({
        name: 'update-user',
        data: { id },
        opts: { removeOnComplete: true },
      }))
    )
    page = data.nextPage
  }
} finally {
  await queue.close()
}
```

## Four at a time

The second script, `worker.mts`, can start updating users as soon as the first page hits Redis.

```ts
import { Worker } from 'bullmq'
import { connection, origin, queueName } from './config.mts'

const worker = new Worker<{ id: string }>(
  queueName,
  async ({ data: { id } }) => {
    const url = new URL(`/users/${encodeURIComponent(id)}/update`, origin)
    const response = await fetch(url, { method: 'POST' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const result = await response.json()
    if (result.success !== true) throw new Error('Update rejected')
  },
  { connection, concurrency: 4 }
)

worker.on('failed', (job, error) => console.error(job?.data.id, error.message))
worker.on('error', console.error)
process.once('SIGINT', () => worker.close())
```

Run `node worker.mts` in one terminal and `node enqueue.mts` in another. When the second one exits, you’ve finished **queueing** the updates. The worker will keep going. Once it’s caught up, Ctrl+C lets it [finish its active jobs](https://docs.bullmq.io/guide/workers/graceful-shutdown) before it exits.

A couple things I’d call out here:

- [Concurrency](https://docs.bullmq.io/guide/workers/concurrency) is how many jobs this worker can have in progress. Four worked for my API. I didn’t need four Node processes or four CPU cores to wait on four HTTP requests.
- Four in flight could still mean 40 requests a second if each one takes 100ms. If your API gives you a quota, use a [rate limiter](https://docs.bullmq.io/guide/rate-limiting) for the updates and account for the page requests too.
- Returning `false` from the worker **completes the job**. That was a bug in my original example. A 500 response won’t make [fetch throw](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#checking_response_status) either. Throwing an `Error` in both cases lets [BullMQ mark the job as failed](https://docs.bullmq.io/guide/retrying-failing-jobs).

I’m removing completed jobs and keeping the failures. Before you retry anything, make sure running the same update twice is safe. The API could’ve saved the change right before your connection dropped.

One thing to watch with 2 million users: the script fetching pages can get way ahead of the worker. I’d run a few pages first and check how quickly the queue grows before turning it loose on the whole thing.

## How long did it take?

The run finished in several hours. The 12 days was a projection from that first loop, not a second run I timed end to end. Four requests at a time alone wouldn’t explain that whole difference.

The part I’d use again even for a much smaller job? If 3 updates fail out of 2 million, I want a list of those 3 user IDs.
