import { expect, it } from 'vitest'

import { intonation, Phrase, score } from './score'

it('holds the sounding note without catching up on release', () => {
  const part = new Phrase()
  part.advance(0.5, 0, false)
  part.advance(45, 0, true)
  part.advance(0.5, 0, false)
  expect(part.cue).toBe(score[0])
  part.advance(0.25, 0, false)
  expect(part.cue).toBe(score[1])
})

it('repeats the complete phrase even when the conductor changes pace', () => {
  const fast = new Phrase()
  const slow = new Phrase()
  const changes = []
  for (let i = 0; changes.length < score.length && i < 3200; i++) {
    const previous = fast.cue
    fast.advance(0.025, 1, false)
    slow.advance(0.025, -1, false)
    if (fast.cue !== previous) changes.push(fast.cue)
  }
  expect(changes).toEqual([...score.slice(1), score[0]])
  expect(slow.cue).not.toBe(score[0])
})

it('locks the major third low and keeps the octave centered', () => {
  expect(intonation(62, 10)).toBe(-14)
  expect(intonation(82, 10)).toBe(0)
})
