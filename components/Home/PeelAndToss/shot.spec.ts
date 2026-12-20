import { describe, expect, it } from 'vitest'

import { aim, trajectory } from './shot'

const rim = { x: 230, y: 120, width: 80 }
const still = { x: 0, y: 0 }

describe('Peel and Toss', () => {
  it('counts deliberate drops, including a ball held above a finger', () => {
    expect(aim({ x: 230, y: 86 }, still, rim).hit).toBe(true)
    expect(aim({ x: 210, y: 165 }, still, rim).hit).toBe(true)
    expect(aim({ x: 181, y: 120 }, still, rim)).toMatchObject({ hit: false, bounce: true })
  })

  it('requires enough speed and direction for a flick at either distance', () => {
    const near = { x: 130, y: 200 }
    const far = { x: -390, y: 120 }
    expect(aim(near, { x: 0.45, y: -0.4 }, rim).hit).toBe(true)
    expect(aim(near, { x: -0.45, y: 0.4 }, rim).hit).toBe(false)
    expect(aim(far, { x: 1.5, y: 0.1 }, rim).hit).toBe(true)
    expect(aim(far, { x: 0.5, y: 0 }, rim).hit).toBe(false)
  })

  it('returns misses to the original logo and sinks hits', () => {
    const home = { x: 36, y: 80 }
    const miss = trajectory(home, { x: 90, y: 120 }, rim, still, 0)
    expect(miss.frames.at(-1)?.transform).toContain('36px, 80px')
    const hit = trajectory(home, rim, rim, still, 0)
    expect(hit.frames.at(-1)?.opacity).toBe(0)
  })
})
