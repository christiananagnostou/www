import { expect, it } from 'vitest'

import { arrange, intonation, Phrase, score } from './score'

it('holds the sounding note without catching up on release', () => {
  const part = new Phrase()
  part.advance(0.5, 0, 0, false)
  const opening = part.cue
  part.advance(45, 0, 0, true)
  part.advance(0.5, 0, 0, false)
  expect(part.cue).toBe(opening)
  part.advance(0.25, 0, 0, false)
  expect(part.cue.notes[3]).toBe(62)
})

it('changes key on the next subdivision without sliding a sustained third', () => {
  const part = new Phrase()
  part.advance(0, -1, 0.5, false)
  const major = part.cue
  expect(major.notes).toContain(74)
  part.advance(0.05, -1, -0.5, false)
  expect(part.cue).toBe(major)
  part.advance(0.25, -1, -0.5, false)
  expect(part.cue.notes).toContain(73)
  expect(part.cue.notes[0]).toBe(major.notes[0])
})

function melloLine(reach: number) {
  return score.flatMap(({ passage }) =>
    Array.from({ length: passage[0] * 4 }, (_, step) => arrange(passage, step, reach, 0).notes[3])
  )
}

it('gives the mellophones more movement on the right, with a shared sustained climax', () => {
  const lines = [-1, 0, 1].map(melloLine)
  const [slow, center, fast] = lines.map((line) => line.filter((pitch, i) => pitch !== line[i - 1]).length)
  expect(fast).toBeGreaterThan(center)
  expect(center).toBeGreaterThan(slow)
  const resolution = score.filter(({ passage }) => passage[2] === 'crest')
  expect(resolution.reduce((sum, { passage }) => sum + passage[0], 0)).toBeGreaterThanOrEqual(5)
})

it('opens up sustained chords on the left and trades the answer between sections on the right', () => {
  const { passage } = score[0]
  const notes = (x: number, y: number, step: number) => arrange(passage, step, x, y).notes
  for (const lift of [0.5, -0.5]) {
    expect(notes(-1, lift, 5)).toEqual(notes(-1, lift, 0))
  }
  expect(notes(-1, 0.5, 0)[3]).toBe(72) // C over B-flat
  expect(notes(-1, -0.5, 0)[3]).toBe(61) // D-flat
  expect(notes(1, 0.5, 4)[4]).not.toBe(notes(1, 0.5, 0)[4])
  expect(notes(1, -0.5, 1)[1]).not.toBe(notes(1, -0.5, 0)[1])
})

it('eases between a slow chorale and a fast run around the original tempo', () => {
  const part = new Phrase()
  const opening = part.tempo
  part.advance(1, -1, 0, false)
  const slow = part.tempo
  expect(slow).toBeLessThan(opening * 0.7)
  part.advance(0.025, 1, 0, false)
  expect(part.tempo).toBeLessThan(opening)
  part.advance(1, 1, 0, false)
  expect(part.tempo).toBeGreaterThan(2 * slow)
})

it('returns to the opening without a new attack, even after changing pace', () => {
  const beats = score.reduce((sum, { passage }) => sum + passage[0], 0)
  for (const reach of [-1, 0, 1]) {
    const part = new Phrase()
    part.advance(0, reach, 0, false)
    const opening = part.cue
    let remaining = beats
    while (remaining > 0.1) {
      part.advance(0.025, reach, 0, false)
      remaining -= (0.025 * part.tempo) / 60
    }
    const before = part.cue
    expect(before).toEqual(opening)
    part.advance(0.14, reach, 0, false)
    expect(part.cue).toBe(before)
  }
})

it('ties every sounding part across the repeat in all nine arrangements', () => {
  const first = score[0]
  const last = score[score.length - 1]
  expect(first.tempo).toBe(last.tempo)
  for (const reach of [-1, 0, 1]) {
    for (const lift of [-0.5, 0, 0.5]) {
      const opening = arrange(first.passage, 0, reach, lift)
      expect(opening.notes[3]).toBeGreaterThan(0)
      expect(arrange(last.passage, last.passage[0] * 4 - 1, reach, lift)).toEqual(opening)
    }
  }
})

it('locks the major third low and keeps the octave centered', () => {
  expect(intonation(62, 10)).toBe(-14)
  expect(intonation(82, 10)).toBe(0)
})
