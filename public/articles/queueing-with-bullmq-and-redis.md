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

We carry over that port number and tell BullMQ that we want to use a local Redis server with a concurrency factor of 4 (or whatever the API that you'll be blasting can handle). The API I was using had a rate limit, and 4 worked for me. That's up to 4 updates going at once, not 4 per second. You'd use a [rate limiter](https://docs.bullmq.io/guide/rate-limiting) for that. And since we're mostly waiting on the API, we don't need 4 CPU cores to do it.

```TypeScript
const API_URL = 'http://localhost:3000'
const BULL_CONFIG = {
  connection: { port: 5050, host: 'localhost' },
  concurrency: 4,
}
```

---

### Create the Queue

To initialize our queue, we need an identifier that will be used as a key prefix in the Redis store and the config to connect to Redis. Just like that, the queue is now hooked up and ready to store jobs.

```TypeScript
const queue = new Queue('users-queue', BULL_CONFIG)
```

---

### Start Filling that Queue

We want to fetch the users immediately after starting this script, so we use a recursive IIFE to go through all the paginated pages of users and fetch all 2 million users. We simply loop through all 250 users returned from each request and add a job to the queue using `queue.add()`. We give the job a name based on the type of job that it is, pass it the data that we want the Worker to receive, and use whatever job [options](https://api.docs.bullmq.io/interfaces/v4.BaseJobOptions.html) fit your needs. Node needs a full URL here, so I'm using `http://localhost:3000` for the example.

```TypeScript
;(async function fetchUsers(pageNum: number = 0) {
  const response = await fetch(`${API_URL}/users?page=${pageNum}`)
  if (!response.ok) throw new Error(`Page ${pageNum}: HTTP ${response.status}`)
  const { users, nextPage } = (await response.json()) as { users: User[]; nextPage: number | null }

  for (const user of users) {
    // Add each user to the queue as a Job
    await queue.add('update-user', user, { removeOnComplete: true })
  }

  // Check if there are more pages
  if (nextPage != null) await fetchUsers(nextPage)
})()
```

---

### Start the Worker

As the jobs continue to be added to the queue, it's time to get working on those jobs. We instantiate a worker with the same identifier of the queue that we used before (`'users-queue'`), giving it a callback function to handle the job when it gets picked up, and passing the same config that we gave the queue so that it's pointed at the correct Redis store.

The callback function we pass the worker accepts a job, which holds the data that we passed it from `queue.add()` (our user), and makes the appropriate fetch request to update that user. One thing to watch out for here: `fetch()` won't throw on a 500, and returning `false` still tells BullMQ the job completed. So if the request fails or the API sends back `success: false`, we throw an error so BullMQ can [mark the job as failed](https://docs.bullmq.io/guide/retrying-failing-jobs).

```TypeScript
const worker = new Worker<User, void>(
  'users-queue',
  async (job: { data: User }) => await updateUser(job.data),
  BULL_CONFIG
)

async function updateUser(user: User) {
  const response = await fetch(`${API_URL}/users/${encodeURIComponent(user.id)}/update`, { method: 'POST' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = (await response.json()) as { success: boolean }
  if (!data.success) throw new Error('Update rejected')
}
```

---

### Listen to Worker Completion

We don't need it for our example, but often times there is a need to do something with the job data after the job has been completed, so the worker allows us to setup an event listener for the completed event like so:

```TypeScript
worker.on('completed', async (job: { data: User }) => {
  console.log(`Job ${job.data.id} Completed!`)
})
```

---

## Put it all together

Fully assembled, our script looks like this:

```TypeScript
import { Queue, Worker } from 'bullmq'

const API_URL = 'http://localhost:3000'
const BULL_CONFIG = {
  connection: { port: 5050, host: 'localhost' },
  concurrency: 4,
}

const QUEUE_NAME = 'users-queue'
const JOB_NAME = 'update-user'

type User = {
  id: string
  info: any
}

const queue = new Queue(QUEUE_NAME, BULL_CONFIG)

const worker = new Worker<User, void>(
  QUEUE_NAME,
  async (job: { data: User }) => await updateUser(job.data),
  BULL_CONFIG
)

// Worker callback to update users
async function updateUser(user: User) {
  const response = await fetch(`${API_URL}/users/${encodeURIComponent(user.id)}/update`, { method: 'POST' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = (await response.json()) as { success: boolean }
  if (!data.success) throw new Error('Update rejected')
}

// Fetch users and add them to the queue
;(async function fetchUsers(pageNum: number = 0) {
  const response = await fetch(`${API_URL}/users?page=${pageNum}`)
  if (!response.ok) throw new Error(`Page ${pageNum}: HTTP ${response.status}`)
  const { users, nextPage } = (await response.json()) as { users: User[]; nextPage: number | null }

  for (const user of users) {
    await queue.add(JOB_NAME, user, { removeOnComplete: true })
  }

  if (nextPage != null) await fetchUsers(nextPage)
})()

// Listen for job completion
worker.on('completed', async (job: { data: User }) => {
  console.log(`Job ${job.data.id} Completed!`)
})
```

---

## Results

With this setup, the time to update all 2 million users went from an estimated 11.6 days down to several hours. Saving energy and time. I hope you learned a thing or two and if you found this article interesting, feel free to hit me up on [GitHub](https://github.com/ChristianAnagnostou) or [X](https://x.com/javascramble). Cheers!
