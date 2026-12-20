import { expect, it } from 'vitest'

import { arrange, intonation, Phrase, score } from './score'

it('holds the sounding note without catching up on release', () => {
  const part = new Phrase()
  part.advance(0.5, 0, false)
  const opening = part.cue
  part.advance(45, 0, true)
  part.advance(0.25, 0, false)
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

it('lets the mello lead the turn, then resolves the fourth under a sustained high B-flat', () => {
  const notes = score.flatMap(({ passage }) =>
    Array.from({ length: passage[0] * 4 }, (_, step) => arrange(passage, step, 0).notes)
  )
  const turn = notes.filter(([, , , , trumpet, lead]) => !trumpet && !lead)
  expect(new Set(turn.map((chord) => chord[3])).size).toBeGreaterThanOrEqual(5)
  const crest = notes.filter(([bass, , , , , lead]) => bass === 34 && lead === 82)
  expect(crest.map((chord) => chord[3])).toEqual([...Array(12).fill(63), ...Array(20).fill(62)])
})

it.each([-0.5, 0, 0.5])('leaves room between the written parts at lift %s', (lift) => {
  for (const { passage } of score) {
    for (let step = 0; step < passage[0] * 4; step++) {
      const pitches = arrange(passage, step, lift).notes.filter(Boolean)
      expect(pitches.every((note, i) => !i || note - pitches[i - 1] >= 2)).toBe(true)
    }
  }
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
