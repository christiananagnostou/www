export type Point = { x: number; y: number }
export type Rim = Point & { width: number }
export type Sample = Point & { time: number }

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

// Keep a short stroke, not just the last pair of events. A delayed pointerup
// while the finger is still should bleed off the remaining momentum.
export function releaseVelocity(samples: Sample[], release: Sample): Point {
  const last = samples[samples.length - 1]
  const end = distance(last, release) > 1 ? release : last
  const start = samples[0]
  const idle = Math.max(0, release.time - last.time - 24)
  const gain = Math.max(0, 1 - idle / 60) / Math.max(16, end.time - start.time)
  return { x: (end.x - start.x) * gain, y: (end.y - start.y) * gain }
}

export function pose({ x, y }: Point, angle = 0, scale = 1) {
  return `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${angle}deg) scale(${scale})`
}

// CSS pixels and milliseconds. The swipe gives travel across the page and
// loft above it. Only test the opening as the ball descends through rim height.
const GRAVITY = 0.004
const SPEED_LIMIT = 2.6
const GAIN = 0.65
const HANG_TIME = 360

function launchFor(velocity: Point) {
  const speed = Math.hypot(velocity.x, velocity.y)
  const gain = GAIN * Math.min(1, SPEED_LIMIT / (speed || 1))
  const time = Math.min(510, HANG_TIME * Math.sqrt(speed))
  return { x: velocity.x * gain, y: velocity.y * gain, time }
}

export function aimedVelocity(start: Point, rim: Rim, power: number) {
  const range = distance(start, rim) || 1
  const speed = (range / (GAIN * HANG_TIME)) ** (2 / 3)
  return { x: ((rim.x - start.x) * speed * power) / range, y: ((rim.y - start.y) * speed * power) / range }
}

// The ball is about a third of the opening at this depth. Glancing
// collisions keep tangential speed but lose energy normal to the wire.
export function contact(p: Point, rim: Rim, velocity: Point, fall: number) {
  const gap = Math.hypot(p.x - rim.x, (p.y - rim.y) * 1.4)
  if (gap < rim.width * 0.28) return { kind: 'basket' } as const
  if (gap > rim.width * 0.58 || (p.y < rim.y && !touchesWire(p, rim))) return { kind: 'miss' } as const

  const radius = distance(p, rim)
  const nx = (p.x - rim.x) / radius
  const ny = (p.y - rim.y) / radius
  const normal = velocity.x * nx + velocity.y * ny
  const outward = Math.abs(normal) * 0.48 + fall * 0.17
  return {
    kind: 'rim',
    x: (velocity.x - normal * nx) * 0.6 + outward * nx,
    y: (velocity.y - normal * ny) * 0.6 + outward * ny,
    lift: fall * 0.42,
  } as const
}

// The rim is drawn almost edge-on. Allow for the radius of the paper
// so a short shot ricochets when its leading edge touches the near wire.
function touchesWire(p: Point, rim: Rim) {
  return Math.hypot(p.x - rim.x, (p.y - rim.y) * 2) <= rim.width * 0.58
}

export function trajectory(from: Point, rim: Rim, velocity: Point, angle: number, raised = 0) {
  const launch = launchFor(velocity)
  const time = Math.max(130, launch.time)
  const atRim = { x: from.x + launch.x * time, y: from.y + launch.y * time }
  const fall = (GRAVITY * time) / 2 + raised / time
  const impact = contact(atRim, rim, launch, fall)
  const spin = Math.sign(launch.x || 1) * Math.min(1.2, Math.hypot(launch.x, launch.y) * 1.6)
  const frames: Keyframe[] = []

  function frame(ms: number, x: number, y: number, scale: number, opacity = 1) {
    frames.push({ offset: ms, transform: pose({ x, y }, angle + spin * ms, scale), opacity })
  }

  let duration = 0
  let x = from.x
  let y = from.y
  for (let i = 0; i <= 16; i++) {
    const t = (time * i) / 16
    const height = (time - t) * (raised / time + (GRAVITY * t) / 2)
    x = from.x + launch.x * t
    y = from.y + launch.y * t - height
    duration = t
    const contactNow = impact.kind === 'rim' && i >= 12 && atRim.y >= rim.y && touchesWire({ x, y }, rim)
    frame(t, x, y, contactNow ? 0.6 : 1 - (0.4 * i) / 16)
    if (contactNow) break
  }

  if (impact.kind === 'basket') {
    duration += 65
    frame(duration, atRim.x + launch.x * 12, atRim.y + 14, 0.36, 0)
  } else {
    // Carry on past the rim (or reflect off it), then lose most of the
    // remaining energy on the floor. Don't pull the ball back mid-bounce.
    const wire = impact.kind === 'rim'
    let vx = wire ? impact.x : launch.x
    let vy = wire ? Math.max(-0.42, impact.y * 0.25 - impact.lift) : launch.y + fall
    const floor = (wire ? rim.y : y) + rim.width * 0.65
    for (let bounce = 0; bounce < 2; bounce++) {
      const speed = Math.sqrt(vy * vy + 2 * GRAVITY * (floor - y))
      const flight = (speed - vy) / GRAVITY
      for (let i = 1; i <= 10; i++) {
        const t = (flight * i) / 10
        frame(duration + t, x + vx * t, y + vy * t + (GRAVITY * t * t) / 2, 0.6, bounce ? 1 - (i / 10) ** 3 : 1)
      }
      duration += flight
      x += vx * flight
      y = floor
      vx *= 0.5
      vy = -Math.min(0.36, speed * 0.26)
    }
  }
  for (const key of frames) key.offset = Number(key.offset) / duration
  return { hit: impact.kind === 'basket', impact, atRim, frames, duration }
}
