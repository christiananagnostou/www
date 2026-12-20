export type Point = { x: number; y: number }
export type Rim = Point & { width: number }

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

// A slow release is a drop. For a flick, project the last stroke onto the
// direction to the rim. The cone gives a long throw the same leeway as a short one.
export function aim(from: Point, velocity: Point, rim: Rim) {
  const dx = rim.x - from.x
  const dy = rim.y - from.y
  const speed = Math.hypot(velocity.x, velocity.y)
  const range = Math.hypot(dx, dy)
  const drop = Math.abs(dx) <= rim.width * 0.52 && dy >= -rim.width * 0.85 && dy <= rim.width * 0.65
  const forward = dx * velocity.x + dy * velocity.y > 0
  const offset = Math.abs(dx * velocity.y - dy * velocity.x)
  const reach = speed * 640
  const flick = speed > 0.18 && forward && reach >= range
  const hit = drop || (flick && offset <= (rim.width * 0.38 + range * 0.27) * speed)
  const bounce = !hit && ((flick && offset <= (rim.width * 0.7 + range * 0.27) * speed) || range < rim.width)
  const side = -dx || velocity.x || 1
  const travel = Math.min(145, 180 / Math.max(1, speed))

  if (hit) return { hit, bounce, end: rim }
  if (bounce) return { hit, bounce, end: { x: rim.x + Math.sign(side) * rim.width * 0.47, y: rim.y } }
  return { hit, bounce, end: { x: from.x + velocity.x * travel, y: from.y + velocity.y * travel + 42 } }
}

export function pose({ x, y }: Point, angle = 0, scale = 1) {
  return `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${angle}deg) scale(${scale})`
}

export function trajectory(home: Point, from: Point, rim: Rim, velocity: Point, angle: number) {
  const { hit, bounce, end } = aim(from, velocity, rim)
  const travel = distance(from, end)
  const lift = Math.min(115, travel * 0.42 + 15)
  const duration = Math.min(560, 170 + travel * 0.85) + (hit ? 85 : 330)
  const landing = hit ? 0.8 : 0.48
  const frames: Keyframe[] = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16
    const x = from.x + (end.x - from.x) * t
    const y = from.y + (end.y - from.y) * t - 4 * lift * t * (1 - t)
    const scale = 1 - (hit ? 0.4 : 0.14) * t
    return { offset: landing * t, transform: pose({ x, y }, angle + t * 235, scale), opacity: 1 }
  })
  if (hit) {
    frames.push({ transform: pose({ x: end.x, y: end.y + 14 }, angle + 270, 0.3), opacity: 0 })
  } else {
    const kick = bounce ? Math.sign(end.x - rim.x) * 36 : 10
    frames.push(
      {
        offset: 0.62,
        transform: pose({ x: end.x + kick, y: end.y - 26 }, angle + 260, 0.9),
        easing: 'cubic-bezier(0.42, 0, 0.23, 1.08)',
        '--toss-fold': 1,
      },
      { transform: pose(home, 360, 0.85), '--toss-fold': 0 }
    )
  }
  return { hit, frames, duration }
}
