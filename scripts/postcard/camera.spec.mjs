import { expect, it } from 'vitest'

import { cameraAt, duration, fps, height, width } from './camera.mjs'

it('returns the lens and the plume to the same position and velocity without a splice', () => {
  expect(cameraAt(duration)).toEqual(cameraAt(0))
  const dt = 0.0001,
    before = cameraAt(-dt),
    start = cameraAt(0),
    after = cameraAt(dt)
  for (const key of Object.keys(start)) {
    expect(Math.abs((after[key] - 2 * start[key] + before[key]) / dt)).toBeLessThan(0.02)
  }
})

it('keeps every moving frame within the original and moves at subpixel precision', () => {
  let previous = cameraAt(0),
    minStep = Infinity,
    maxStep = 0
  for (let i = 1; i <= fps * duration; i++) {
    const v = cameraAt(i / fps),
      half = v.span / 2
    expect(v.x - half).toBeGreaterThan(0)
    expect(v.x + half).toBeLessThan(1024)
    expect(v.y - (half * height) / width).toBeGreaterThan(0)
    expect(v.y + (half * height) / width).toBeLessThan(680)
    const delta = Math.hypot(v.x - previous.x, v.y - previous.y)
    minStep = Math.min(minStep, delta)
    maxStep = Math.max(maxStep, delta)
    previous = v
  }
  expect(minStep).toBeGreaterThan(0)
  expect(maxStep).toBeLessThan(0.5)
})
