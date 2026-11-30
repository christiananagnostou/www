import { expect, it } from 'vitest'
import { duration, phraseAt } from './score'

it('interpolates three independent cues from the performance across the loop', () => {
  expect(duration).toBe(68)
  expect(phraseAt(0)).toEqual(phraseAt(duration))
  for (const key of ['energy', 'pitch', 'attack'] as const) {
    const samples = Array.from({ length: duration * 12 }, (_, i) => phraseAt(i / 12)[key])
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.3)
    expect(phraseAt(7 / 12 + 1 / 24)[key]).toBeCloseTo((samples[7] + samples[8]) / 2)
    expect(phraseAt(-1 / 24)[key]).toBeCloseTo((samples.at(-1)! + samples[0]) / 2)
  }
  expect(phraseAt(21).energy).not.toBe(phraseAt(21).pitch)
})
