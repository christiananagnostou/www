import { expect, it } from 'vitest'

import { cameraAt, duration } from './camera.mjs'

const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
const direction = ({ eye, look }) => look.map((p, i) => (p - eye[i]) / distance(look, eye))

it('returns to the same frame with the same camera, subject and lens velocity', () => {
  expect(cameraAt(duration)).toEqual(cameraAt(0))
  const step = 0.0001
  const [before, splice, after] = [-step, 0, step].map((t) => {
    const { eye, look, lens } = cameraAt(t)
    return [...eye, ...look, lens]
  })
  for (const [i, v] of splice.entries()) {
    const incoming = (v - before[i]) / step
    const outgoing = (after[i] - v) / step
    expect(Math.abs(incoming - outgoing)).toBeLessThan(0.01)
  }
})

it('travels in every frame, without cuts or a flipped sightline during the close-up', () => {
  const fps = 30
  let smallestStep = Infinity,
    largestStep = 0,
    tightestTurn = 1
  let frame = cameraAt(0)
  for (let i = 1; i <= duration * fps; i++) {
    const next = cameraAt(i / fps),
      step = distance(frame.eye, next.eye)
    const forward = direction(frame),
      toward = direction(next)
    smallestStep = Math.min(smallestStep, step)
    largestStep = Math.max(largestStep, step)
    tightestTurn = Math.min(
      tightestTurn,
      forward.reduce((sum, v, k) => sum + v * toward[k], 0)
    )
    frame = next
  }
  expect(smallestStep).toBeGreaterThan(0)
  expect(largestStep).toBeLessThan(0.35) // metres per frame, including the return to the wide
  expect(tightestTurn).toBeGreaterThan(Math.cos((5 * Math.PI) / 180))
})
