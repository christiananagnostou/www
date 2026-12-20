import { describe, expect, it } from 'vitest'

import { aimedVelocity, contact, releaseVelocity, trajectory } from './shot'

const rim = { x: 200, y: 90, width: 80 }
const start = { x: 100, y: 190 }
const diagonal = (speed: number) => trajectory(start, rim, { x: speed, y: -speed }, 0)

describe('Peel and Toss', () => {
  it('falls short, glances off either side, scores or overshoots along the same line', () => {
    const shots = [0.3, 0.42, 0.5, 0.56, 0.71].map(diagonal)
    expect(shots.map((shot) => shot.impact.kind)).toEqual(['miss', 'rim', 'basket', 'rim', 'miss'])
    expect(shots[0].atRim.x).toBeLessThan(rim.x)
    expect(shots[4].atRim.x).toBeGreaterThan(rim.x)
    expect(shots[2].atRim.x).not.toBe(rim.x)
    expect(trajectory(start, rim, { x: 0.7, y: -0.1 }, 0).hit).toBe(false)
  })

  it('reflects glancing blows outward and damps the tangential motion', () => {
    for (const side of [-1, 1]) {
      const hit = contact({ x: rim.x + 32 * side, y: rim.y }, rim, { x: -0.5 * side, y: 0.2 }, 0.5)
      if (hit.kind !== 'rim') throw new Error('Expected contact with the rim')
      expect(hit.x * side).toBeGreaterThan(0)
      expect(hit.x * side).toBeLessThan(0.5)
      expect(hit.y).toBeGreaterThan(0)
      expect(hit.y).toBeLessThan(0.2)
    }
  })

  it('averages release jitter and lets a held ball drop without momentum', () => {
    const samples = [
      { x: 0, y: 60, time: 0 },
      { x: 30, y: 30, time: 56 },
      { x: 30, y: 30, time: 60 },
    ]
    expect(releaseVelocity(samples, { ...samples[2], time: 65 })).toEqual({ x: 0.5, y: -0.5 })
    const still = releaseVelocity(samples, { x: 32, y: 30, time: 160 })
    expect(still.x).toBeCloseTo(0)
    expect(still.y).toBeCloseTo(0)
    expect(trajectory(rim, rim, still, 0, 34).hit).toBe(true)
    expect(trajectory({ ...rim, y: 140 }, rim, still, 0).hit).toBe(false)
  })

  it('keeps an accessible lob but does not score a tap or an overcharged throw', () => {
    for (const power of [0.36, 1, 1.5]) {
      expect(trajectory(start, rim, aimedVelocity(start, rim, power), 0).hit).toBe(power === 1)
    }
  })
})
