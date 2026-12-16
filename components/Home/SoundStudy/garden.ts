export type Point = { x: number; y: number }
export type Seed = Point & { planted: number; struck: number; strength: number }

// Keep the crossing time independent of the width of the mobile strip.
export const waveSpeed = (width: number, height: number) => 0.45 * Math.max(width, height)
export const lifetime = 10
export const starters: Seed[] = [
  { x: 0.28, y: 0.38, planted: 0, struck: -0.48, strength: 1 },
  { x: 0.69, y: 0.57, planted: 0, struck: -0.95, strength: 1 },
  { x: 0.45, y: 0.76, planted: 0, struck: -0.26, strength: 1 },
]

export class Garden {
  seeds: Seed[] = []

  plant(point: Point, time: number) {
    if (this.seeds.length === 6) this.seeds.shift()
    this.seeds.push({ ...point, planted: time, struck: time, strength: 1 })
  }

  // A ring can strike each neighbor only on the frame its front passes them.
  advance(
    previous: number,
    time: number,
    width: number,
    height: number,
    ring?: (point: Point, strength: number) => void
  ) {
    while (this.seeds.length && time - this.seeds[0].planted >= lifetime) this.seeds.shift()
    const speed = waveSpeed(width, height)
    for (const source of this.seeds) {
      if (source.strength < 0.18 || source.struck >= time) continue
      for (const target of this.seeds) {
        if (time - target.struck < 0.24) continue
        const distance = Math.hypot((target.x - source.x) * width, (target.y - source.y) * height)
        const arrival = source.struck + distance / speed
        if (previous < arrival && arrival <= time) {
          target.struck = time
          target.strength = source.strength * 0.76
          ring?.(target, target.strength)
        }
      }
    }
  }
}
