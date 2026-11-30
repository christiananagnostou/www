import { expect, it } from 'vitest'
import { analyze, rate } from './analyze.mjs'

it('distinguishes a louder held note from a higher note at the same volume', () => {
  const pcm = Float32Array.from({ length: rate * 6 }, (_, i) => {
    const t = i / rate,
      amplitude = t < 2 ? 0.12 : 0.5,
      note = t < 4 ? 392 : 659.25
    return amplitude * (Math.sin(2 * Math.PI * note * t) + 0.15 * Math.sin(4 * Math.PI * note * t))
  })
  const result = analyze(pcm),
    bytes = Buffer.from(result.data, 'base64')
  const row = (t) => [...bytes.subarray(t * result.hz * 3, t * result.hz * 3 + 3)]
  const [quiet, low] = row(1),
    [loud, same] = row(3),
    [, high] = row(5)
  expect(loud - quiet).toBeGreaterThan(80)
  expect(Math.abs(same - low)).toBeLessThan(12)
  expect(high - low).toBeGreaterThan(40)
  expect(result.duration).toBe(6)
})
