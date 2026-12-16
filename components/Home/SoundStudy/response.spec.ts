import { expect, it } from 'vitest'

import { response } from './response'

it('lights the center then the rim on the audio clock, not on each frame of a sustained note', () => {
  const notes = [{ note: 34, at: 10, rate: 1 }]
  expect(response(notes, 9.99, 0)).toEqual(response([], 0, 0))
  const attack = response(notes, 10.11, 0)
  const echo = response(notes, 10.27, 0)
  expect(attack.body).toBeGreaterThan(attack.rim)
  expect(echo.rim).toBeGreaterThan(echo.body)
  expect(response(notes, 30, 0)).toMatchObject({ body: 0, rim: 0, low: attack.low })
  expect(response(notes, 10.11, 0)).toEqual(attack)
})

it('responds to the playing parts, including changes of register and the optional trumpet', () => {
  const mello = { note: 65, at: 0, rate: 1 }
  const lead = { note: 77, at: 2, rate: 1 }
  const voices = [undefined, undefined, undefined, mello, undefined, lead]
  const solo = response(voices, 2.1, 0)
  expect(solo).toMatchObject({ body: 0, high: 0 })
  const duet = response(voices, 2.1, 0.8)
  expect(duet.body).toBeGreaterThan(solo.body)
  expect(duet.high).toBeGreaterThan(solo.high)
  mello.note = 70
  expect(response(voices, 2.1, 0).melody).toBeGreaterThan(solo.melody)
})

it('lets a slow chord bloom longer than a fast attack without retriggering either one', () => {
  const attack = { note: 65, at: 0 }
  const pulse = (rate: number, time: number) => response([{ ...attack, rate }], time, 1)
  expect(pulse(0.6, 0.3).body).toBeGreaterThan(pulse(1.6, 0.3).body)
  expect(pulse(1.6, 0.15).rim).toBeGreaterThan(pulse(0.6, 0.15).rim)
})
