import { expect, it } from 'vitest'

import { sectionMix } from './ensemble'
import { response } from './response'

it('lights the center then the rim on the audio clock, not on each frame of a sustained note', () => {
  const notes = [{ note: 34, at: 10, mix: { value: 1 } }]
  expect(response(notes, 9.99)).toEqual(response([], 0))
  const attack = response(notes, 10.11)
  const echo = response(notes, 10.27)
  expect(attack.body).toBeGreaterThan(attack.rim)
  expect(echo.rim).toBeGreaterThan(echo.body)
  expect(response(notes, 30)).toMatchObject({ body: 0, rim: 0, low: attack.low })
  expect(response(notes, 10.11)).toEqual(attack)
})

it('responds to the playing parts, including changes of register and the optional trumpet', () => {
  const mello = { note: 65, at: 0, mix: { value: 1 } }
  const lead = { note: 77, at: 2, mix: { value: 0 } }
  const voices = [undefined, undefined, undefined, mello, undefined, lead]
  const solo = response(voices, 2.1)
  expect(solo).toMatchObject({ body: 0, high: 0 })
  lead.mix.value = 0.8
  const duet = response(voices, 2.1)
  expect(duet.body).toBeGreaterThan(solo.body)
  expect(duet.high).toBeGreaterThan(solo.high)
  mello.note = 70
  expect(response(voices, 2.1).melody).toBeGreaterThan(solo.melody)
})

it('shifts the spotlight across the arc without silencing the rest of the chord', () => {
  const stops = [0, 0.25, 0.5, 0.75, 1].map(sectionMix)
  const peaks = sectionMix().map((_, i) => Math.max(...stops.map((position) => position[i])))
  expect(peaks).toEqual([stops[0][0], stops[1][1], stops[1][2], stops[2][3], stops[3][4], stops[4][5]])
  expect(Math.min(...stops.flat())).toBeGreaterThan(0)
  expect(sectionMix(0.375)).toEqual(stops[1].map((gain, i) => (gain + stops[2][i]) / 2))
})

it('brings the first mello well above its accompaniment at the center', () => {
  const [bass, euph, bari, mello, trumpet, lead] = sectionMix(0.5)
  expect(mello).toBeGreaterThan(2 * Math.max(bass, euph, bari, trumpet, lead))
  expect(mello).toBeGreaterThan(1.5 * sectionMix()[3])
})
