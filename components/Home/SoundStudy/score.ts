// Concert pitch. Keep shared notes in the same chair so they ring through a change.
// Tuba, euphonium, baritone, mellophone (sustained), trumpet, split lead.
const voicings = {
  call: [34, 53, 58, 65, 0, 0],
  Bb: [34, 53, 58, 65, 74, 77],
  Gm: [31, 50, 58, 65, 74, 77],
  Eb: [39, 46, 55, 65, 70, 74],
  Fsus: [29, 48, 58, 65, 72, 77],
  F: [29, 48, 57, 65, 72, 77],
  Cm: [36, 51, 55, 62, 70, 75],
  Dm: [38, 45, 53, 65, 72, 77],
  Ab: [32, 51, 60, 67, 70, 75],
  crest: [34, 53, 58, 62, 77, 82],
  fourth: [34, 53, 58, 63, 77, 82],
  ninth: [34, 53, 58, 62, 72, 77],
} as const

type Chord = keyof typeof voicings
type Passage = readonly [
  beats: number,
  level: number | readonly [from: number, to: number],
  chord: Chord,
  melody: readonly number[],
  run?: readonly number[],
]

// Notes within a figure share the time evenly. Repeated pitches are tied.
function section(tempo: number, ...passages: Passage[]) {
  return passages.map((passage) => ({ tempo, passage }))
}

export const score = [
  ...section(
    74,
    // The first mello's pickup straddles the repeat.
    [2, 0.57, 'call', [65, 65, 65, 62], [65, 65, 67, 65, 62, 60, 62, 65]],
    [2, 0.65, 'Bb', [65, 70, 70, 70], [67, 69, 70, 70, 70, 69, 67, 65]],
    [4, 0.62, 'Gm', [69, 69, 69, 70, 69, 67, 65, 65], [62, 65, 67, 69, 70, 69, 67, 65]],
    [2, 0.69, 'Eb', [65, 67], [63, 65, 67, 70]],
    [2, 0.76, 'Eb', [70, 70, 67, 65], [74, 72, 70, 67, 65, 67, 70, 67]],
    [2, 0.84, 'Fsus', [67], [65, 67, 70, 72]],
    [2, 0.74, 'F', [65, 65, 63, 60], [69, 67, 65, 63, 60, 63, 65, 63]],
    [4, [0.87, 1], 'ninth', [62], [62, 62, 62, 62, 65, 67, 70, 65]],
    [2, 0.84, 'Bb', [65, 65, 62, 60], [65, 62, 60, 58]]
  ),
  ...section(
    86,
    // A quicker answer, with a turn on the way up and a falling sequence.
    [2, 0.6, 'Gm', [62, 65, 67, 69], [62, 65, 67, 69, 70, 69, 67, 65]],
    [2, 0.65, 'Gm', [70, 69, 67, 65], [67, 69, 70, 74, 74, 74, 70, 67]],
    [2, 0.63, 'Cm', [63, 67, 70, 67], [63, 67, 70, 70]],
    [2, 0.68, 'Cm', [65, 67, 70, 72, 70, 67, 65, 63]],
    [4, 0.71, 'Eb', [62, 65, 67, 70, 74, 72, 70, 67], [62, 62, 65, 67, 70, 70, 70, 70, 74, 72, 70, 67, 65, 67, 70, 65]],
    [2, 0.78, 'F', [69, 67, 65, 60], [69, 70, 72, 69, 67, 65, 63, 60]],
    [2, 0.6, 'Dm', [62, 65, 65, 65], [62, 65, 69, 65]],

    // Open out into A-flat and let the middle voices climb back.
    [4, [0.81, 0.58], 'Ab', [67, 67, 67, 63], [67, 70, 72, 70, 67, 63, 60, 63]],
    [4, 0.59, 'Eb', [63, 63, 65, 67], [62, 63, 65, 67, 70, 67, 65, 63]],
    [4, 0.68, 'Cm', [67, 67, 67, 65, 63, 65, 67, 70], [63, 65, 67, 70, 72, 74, 72, 70]],
    [3, 0.87, 'Fsus', [72, 70, 67], [72, 70, 67, 65, 67, 70]],
    [1, 0.76, 'F', [65], [69, 67, 65, 63]]
  ),
  ...section(
    68,
    // Reprise. The high B-flat stays up through the fourth resolving to the third.
    [4, 0.89, 'Bb', [65, 65, 65, 62, 65, 70, 70, 70], [65, 67, 70, 72, 74, 72, 70, 65]],
    [4, 0.84, 'Gm', [69, 67, 65, 70], [67, 69, 70, 74, 72, 70, 69, 65]],
    [4, [0.75, 0.94], 'Eb', [70, 70, 70, 67], [67, 70, 74, 72, 70, 67, 65, 63]],
    [2, 0.89, 'Fsus', [67], [65, 67, 70, 72]],
    [2, 0.82, 'F', [65, 60], [69, 67, 65, 60]],
    [3, [1, 0.77], 'fourth', [63]],
    [3, [0.77, 1.03], 'crest', [62]],
    [2, [1.03, 0.8], 'crest', [62]],
    [2, 0.84, 'ninth', [62, 65], [62, 65, 67, 70]],
    [2, 0.72, 'Bb', [70, 69, 67, 65], [74, 72, 70, 65]]
  ),
  ...section(
    74,
    // Bring the mello back through the bar line over a common pedal.
    [4, [0.64, 0.55], 'Eb', [65, 67, 65, 63], [67, 70, 67, 65, 63, 62, 63, 65]],
    [2, 0.55, 'Bb', [62, 60], [62, 65, 62, 60]],
    [2, 0.57, 'call', [58, 60, 62, 65], [58, 60, 62, 63, 65, 67, 65, 65]]
  ),
]

// A darker pass lowers the third, sixth and seventh of B-flat together,
// including passing tones. Keep a common fifth instead of pitch-bending.
function minor(note: number) {
  const pitch = note % 12
  return pitch === 2 || pitch === 7 || pitch === 9 ? note - 1 : note
}

export type Cue = { notes: readonly number[]; level: number }

export function arrange(
  [beats, dynamics, chord, melody, run]: Passage,
  step: number,
  reach: number,
  lift: number
): Cue {
  const fraction = step / (beats * 4)
  const level = typeof dynamics === 'number' ? dynamics : dynamics[0] + (dynamics[1] - dynamics[0]) * fraction
  const broad = reach < -0.35
  const quick = reach > 0.35
  const bright = lift > 0.18
  const dark = lift < -0.18
  let harmony = chord
  if (chord === 'call' && (broad || bright || dark)) harmony = 'Bb'
  if (bright || dark) {
    if (chord === 'Gm') harmony = 'Eb'
    if (chord === 'Dm') harmony = 'F'
    if (chord === 'Cm') harmony = 'Ab'
  }

  const notes: number[] = [...voicings[harmony]]
  const line = quick && run ? run : melody
  if (!broad) notes[3] = line[Math.floor(fraction * line.length)]
  if (bright && harmony === 'Bb') notes[5] = 82

  // Open the sustained B-flat into a ninth, or bring the minor third down into the mellophones.
  if (broad && harmony === 'Bb') {
    if (bright) notes[3] = 72
    if (dark) notes[3] = 62
  }

  // Answer the run with a trumpet call above or a syncopated euphonium pedal below.
  if (quick && bright && (step % 8 === 4 || step % 8 === 5)) notes[4] = notes[2] + 12
  if (quick && dark && (step % 4 === 1 || step % 4 === 2)) notes[1] = notes[0] + 12
  return { level, notes: dark ? notes.map(minor) : notes }
}

// Small offsets in cents from equal temperament. Converge on pure
// thirds and fifths as the sound opens; never bend between scale degrees.
const cents = [0, 0, 4, 16, -14, -2, 0, 2, 0, -16, -4, -12]

export function intonation(note: number, root: number) {
  return cents[(note - root) % 12]
}

// The neutral gesture keeps the written tempo. Sound and silent motion use the same scale.
export function tempoScale(reach: number) {
  return 1 + reach * (reach < 0 ? 0.42 : 0.64)
}

export class Phrase {
  private index = 0
  private beat = 0
  private step = -1
  tempo = score[0].tempo
  cue = arrange(score[0].passage, 0, 0, 0)

  advance(seconds: number, reach: number, lift: number, hold: boolean) {
    const pace = score[this.index].tempo * tempoScale(reach)
    this.tempo += (pace - this.tempo) * (1 - Math.exp(-seconds * 2))
    if (hold && this.step >= 0) return
    this.beat += (seconds * this.tempo) / 60
    while (this.beat >= score[this.index].passage[0]) {
      this.beat -= score[this.index].passage[0]
      this.index = (this.index + 1) % score.length
      this.step = -1
    }

    // Latch changes to a sixteenth so a drag can't chatter between voicings.
    const step = Math.floor(this.beat * 4)
    if (step === this.step) return
    this.step = step
    const next = arrange(score[this.index].passage, step, reach, lift)
    if (this.cue.level !== next.level || next.notes.some((note, i) => note !== this.cue.notes[i])) this.cue = next
  }
}
