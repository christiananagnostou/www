import { expect, it } from 'vitest'

import { arrange, intonation, Phrase, score } from './score'

it('holds the sounding note without catching up on release', () => {
  const part = new Phrase()
  part.advance(0.5, 0, false)
  const opening = part.cue
  part.advance(45, 0, true)
  part.advance(0.5, 0, false)
  expect(part.cue).toBe(opening)
  part.advance(0.25, 0, false)
  expect(part.cue.notes[3]).toBe(62)
})

it('changes key on the next subdivision without sliding a sustained third', () => {
  const part = new Phrase()
  part.advance(0, 0.5, false)
  const major = part.cue
  expect(major.notes).toContain(74)
  part.advance(0.05, -0.5, false)
  expect(part.cue).toBe(major)
  part.advance(0.25, -0.5, false)
  expect(part.cue.notes).toContain(73)
  expect(part.cue.notes[0]).toBe(major.notes[0])
})

it('keeps the lyrical mello line and sustained climax in the written score', () => {
  const line = score.flatMap(({ passage }) =>
    Array.from({ length: passage[0] * 4 }, (_, step) => arrange(passage, step, 0).notes[3])
  )
  expect(line.filter((pitch, i) => pitch !== line[i - 1])).toHaveLength(94)
  const resolution = score.filter(({ passage }) => passage[2] === 'crest')
  expect(resolution.reduce((sum, { passage }) => sum + passage[0], 0)).toBeGreaterThanOrEqual(5)
})

it.each([-0.5, 0, 0.5])('ties every sounding part across the repeat at lift %s', (lift) => {
  const part = new Phrase()
  part.advance(0, lift, false)
  const opening = part.cue
  let remaining = score.reduce((sum, { passage }) => sum + passage[0], 0)
  while (remaining > 0.1) {
    part.advance(0.025, lift, false)
    remaining -= (0.025 * part.tempo) / 60
  }
  const before = part.cue
  expect(before).toEqual(opening)
  part.advance(0.14, lift, false)
  expect(part.cue).toBe(before)
})

it('locks the major third low and keeps the octave centered', () => {
  expect(intonation(62, 10)).toBe(-14)
  expect(intonation(82, 10)).toBe(0)
})
