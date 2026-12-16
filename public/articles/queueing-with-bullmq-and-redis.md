---
title: 'Queueing with BullMQ and Redis'
dateCreated: 'Oct 06, 2023'
summary: 'Scaling async tasks with concurrency is scary fast'
coverImg: '/img/articles/queueing-with-bullmq-and-redis/cover-image.webp'
hidden: false
categories: 'backend'
---

I recently had to query an API for 2 million users and update some data on each of those users. Seems simple enough, but let's break down what's actually going on here. The problem was that I could only query from `/users` in increments of 250, and for each user, another API call to `/users/:user_id/update` needed to be made to update the user information.

### Naive Approach

The easy way to solve this is to query for the 250 users, loop through those users, and send a request to update each user before going to get the next set of 250 users. Only issue here is that this is very time consuming. Even with fast internet and a M1 Mac, I was capping out at around 120 requests per minute, and to get through 2 million users, it would take about 278 hours or 11.6 days of constant running. Yikes.

## Crank it with Concurrency

Our computers are surely capable of handling more than one task at a time, so we can leverage that by running the requests concurrently in a single Node process. To help us with this, we're going to employ the use of [BullMQ](https://docs.bullmq.io/), a queueing system built on top of [Redis](https://redis.io/) that will allow us to focus on cranking through our API updates instead of spending hours building out a robust queueing system.

Let's see how that's done...

### Redis Setup

Using BullMQ means we need to have a local (or remote) Redis server running. We just need the queue and worker to point to the same Redis server, so [install Redis](https://redis.io/docs/getting-started/) and toss this into your command prompt:

```shell
$ redis-server --port 5050
```

---

### BullMQ Config

We carry over that port number and use the same Redis connection settings for the queue and the worker.

```TypeScript
const connection = { host: 'localhost', port: 5050 }
```

---

### Create the Queue

To initialize our queue, we give it a name and tell it how to connect to Redis. All we need to update a user is their ID, so that's all I'm going to toss in the queue.

```TypeScript
type User = { id: string }
const queue = new Queue<User>('users-queue', { connection })
```

---

### Start Filling that Queue

We grab 250 users at a time and add a job for each one with `queue.add()`. Once we've gone through all 250, we grab the next page and do it all over again.

I'm leaving the API calls out for now. I'll show you what `getUsers` and `updateUser` look like at the bottom.

```TypeScript
async function queueUsers(page = 0) {
  const { users, nextPage } = await getUsers(page)

  for (const { id } of users) {
    await queue.add('update-user', { id }, { removeOnComplete: true })
  }

  if (nextPage != null) await queueUsers(nextPage)
}
```

---

### Start the Worker

Now for the fun part. We give the worker the same queue name, and it starts picking up jobs as we add them. Remember that `{ id }` we passed to `queue.add()`? That's `job.data`.

The API I was using had a rate limit, and 4 worked for me. That's up to 4 updates going at once, not 4 per second. You'd use a [rate limiter](https://docs.bullmq.io/guide/rate-limiting) for that. And since we're mostly waiting on the API, we don't need 4 CPU cores to do it.

```TypeScript
// updateUser throws on failure so BullMQ can mark the job as failed.
const worker = new Worker<User>(queue.name, (job) => updateUser(job.data.id), {
  connection,
  concurrency: 4,
})
```

---

### Listen to Worker Completion

We don't need it for our example, but if you want to do something once a job's done, you can listen for the `completed` event like so:

```TypeScript
worker.on('completed', (job) => {
  console.log(`Job ${job.data.id} Completed!`)
})
```

---

## Put it all together

Here's the whole thing, API calls and all. I'm using `http://localhost:3000` for the example. Swap in your own API and adjust `getUsers` and `updateUser` to match.

```TypeScript
import { Queue, Worker } from 'bullmq'

type User = { id: string }

const API_URL = 'http://localhost:3000'
const connection = { host: 'localhost', port: 5050 }
const queue = new Queue<User>('users-queue', { connection })

const worker = new Worker<User>(queue.name, (job) => updateUser(job.data.id), {
  connection,
  concurrency: 4,
})

worker.on('completed', (job) => {
  console.log(`Job ${job.data.id} Completed!`)
})

async function queueUsers(page = 0) {
  const { users, nextPage } = await getUsers(page)

  for (const { id } of users) {
    await queue.add('update-user', { id }, { removeOnComplete: true })
  }

  if (nextPage != null) await queueUsers(nextPage)
}

async function getUsers(page: number) {
  const response = await fetch(`${API_URL}/users?page=${page}`)
  if (!response.ok) throw new Error(`Page ${page}: HTTP ${response.status}`)
  return response.json() as Promise<{ users: User[]; nextPage: number | null }>
}

async function updateUser(id: string) {
  const response = await fetch(`${API_URL}/users/${encodeURIComponent(id)}/update`, { method: 'POST' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)

  // Returning false would still complete the job.
  const { success } = (await response.json()) as { success: boolean }
  if (!success) throw new Error('Update rejected')
}

await queueUsers()
```

---

## Results

With this setup, the time to update all 2 million users went from an estimated 11.6 days down to several hours. Saving energy and time. I hope you learned a thing or two and if you found this article interesting, feel free to hit me up on [GitHub](https://github.com/ChristianAnagnostou) or [X](https://x.com/javascramble). Cheers!
