import { expect, it } from 'vitest'

import { arc, panFor, seatOrigin, soloSeat } from './arc.mjs'
import { notes } from './score.mjs'

it('places the solo and all five sounding sections in the same conductor-facing arc', () => {
  const order = ['trumpet', 'mello', 'contra', 'euph', 'bari']
  expect([...new Set(arc.map((seat) => seat.name))]).toEqual(order)
  expect(arc.filter((seat) => seat.name === 'mello').at(-2)).toBe(soloSeat)
  expect(arc.filter((seat) => seat.solo)).toHaveLength(1)
  expect(seatOrigin(soloSeat)[0]).toBeLessThan(0)
  const stereo = order.map(panFor)
  expect(stereo).toEqual(stereo.toSorted((a, b) => a - b))
  expect(stereo[1]).toBeLessThan(0)
  expect(stereo[2]).toBeGreaterThan(0)
  for (const part of order) expect(notes.some((note) => note.part === part)).toBe(true)
})
