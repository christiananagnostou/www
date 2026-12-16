import { expect, it, vi } from 'vitest'

import { Garden, lifetime } from './garden'

it('plays a neighbor only as the wave reaches it and attenuates the return echo', () => {
  const garden = new Garden()
  const note = vi.fn()
  const left = { x: 0.25, y: 0.5 }
  const right = { x: 0.7, y: 0.5 }
  garden.plant(left, 0)
  garden.plant(right, 0.8)
  garden.advance(0.8, 1.01, 2, 2, note)
  expect(note).not.toHaveBeenCalled()
  garden.advance(1.78, 1.81, 2, 2, note)
  expect(note).toHaveBeenCalledWith(expect.objectContaining(left), 0.76)
  garden.advance(1.81, 2, 2, 2, note)
  expect(note).toHaveBeenCalledTimes(1)
  garden.advance(2.8, 2.83, 2, 2, note)
  expect(note).toHaveBeenLastCalledWith(expect.objectContaining(right), 0.76 ** 2)
})

it('bounds rapid taps and clears the composition after the last note fades', () => {
  const garden = new Garden()
  for (let i = 0; i < 20; i++) garden.plant({ x: i / 20, y: 0.5 }, 0)
  expect(garden.seeds).toHaveLength(6)
  garden.advance(lifetime - 0.01, lifetime, 2, 2, vi.fn())
  expect(garden.seeds).toHaveLength(0)
})
