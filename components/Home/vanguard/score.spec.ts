import { expect, it } from 'vitest'
import { duration, phraseAt } from './score'

it('retains real dynamics and pitch without letting single notes throw the drawing around', () => {
  expect(duration).toBe(68)
  for (const key of ['energy', 'pitch'] as const) {
    const samples = Array.from({ length: duration * 60 }, (_, frame) => phraseAt(frame / 60)[key])
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.3)
    const quarterSecond = samples.map((v, i) => Math.abs(v - samples[(i + 15) % samples.length]))
    expect(Math.max(...quarterSecond)).toBeLessThan(0.15)
  }
  expect(phraseAt(21).energy).not.toBe(phraseAt(21).pitch)
})

it('carries velocity through every cue boundary, including the last frame into the first', () => {
  expect(phraseAt(0)).toEqual(phraseAt(duration))
  expect(phraseAt(-0.25)).toEqual(phraseAt(duration - 0.25))
  const dt = 0.001
  for (const key of ['energy', 'pitch'] as const) {
    for (let t = 0; t < duration; t += 0.5) {
      const v = phraseAt(t)[key]
      const entering = (v - phraseAt(t - dt)[key]) / dt
      const leaving = (phraseAt(t + dt)[key] - v) / dt
      expect(Math.abs(entering - leaving)).toBeLessThan(0.001)
    }
  }
})
