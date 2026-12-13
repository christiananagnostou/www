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

## Four updates at a time

Most of that time my Mac was just sitting there waiting for the API to respond. While I was waiting on user #1, I could’ve been updating users #2, #3 and #4.

I could’ve tossed all 250 requests into `Promise.all()`, but the API had a rate limit. And if a handful of those updates failed, I wanted to know which ones.

That’s where [BullMQ](https://docs.bullmq.io/) came in. I put each user’s ID in a Redis queue and let one worker handle up to four updates at once. As soon as one finished, the worker could grab the next one. No waiting for the slowest request in a batch.

## Here’s the code

This is one file. Start Redis locally, run `npm install bullmq@6 ioredis@6` and point `api` at your test server. My example starts at page 0 and expects `/users` to return `{ users, nextPage }`, with `nextPage` set to `null` on the last page.

```js
import { Queue, Worker } from 'bullmq'

const api = 'http://localhost:3000'
const connection = { host: '127.0.0.1', port: 6379 }
const queue = new Queue('user-updates', { connection })

async function updateUser(job) {
  const id = encodeURIComponent(job.data.id)
  const response = await fetch(`${api}/users/${id}/update`, { method: 'POST' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)

  const { success } = await response.json()
  if (!success) throw new Error('Update rejected')
}

const worker = new Worker(queue.name, updateUser, { connection, concurrency: 4 })
worker.on('failed', (job, error) => console.error(job?.data.id, error.message))
worker.on('error', console.error)

let page = 0
while (page !== null) {
  const response = await fetch(`${api}/users?page=${page}`)
  if (!response.ok) throw new Error(`Page ${page}: HTTP ${response.status}`)

  const { users, nextPage } = await response.json()
  await queue.addBulk(
    users.map(({ id }) => ({
      name: 'update-user',
      data: { id },
      opts: { removeOnComplete: true },
    }))
  )
  page = nextPage
}

await queue.close()
process.once('SIGINT', () => worker.close())
```

Save it as `updates.mjs` and run `node updates.mjs`. The loop adds a page at a time. When it finishes, the worker keeps going. Once it’s caught up, Ctrl+C shuts it down.

Two things worth pointing out:

- [Concurrency](https://docs.bullmq.io/guide/workers/concurrency) is how many updates can be in progress, not how many you can send per second. If your API gives you a quota, that’s what a [rate limiter](https://docs.bullmq.io/guide/rate-limiting) is for.
- Returning `false` from the worker still counts as a completed job. I actually got this wrong in the original post. If the server returns a 500 or sends back `{ "success": false }`, I want BullMQ to [keep that job as a failure](https://docs.bullmq.io/guide/retrying-failing-jobs). That’s why I throw an error.

## How long did it take?

The updates finished in several hours. The 12 days was an estimate from my first loop, so I wouldn’t use those two numbers as a benchmark.

My favorite part, though? If 3 out of 2 million updates fail, I’ve got 3 user IDs to look at.
