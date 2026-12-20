// Concert pitch: tuba, euphonium, baritone, first mellophone, trumpet, split lead.
// Each figure divides its beats evenly. Repeated notes tie, zero is a rest.
type Line = number | readonly number[]
type Passage = readonly [
  beats: number,
  level: number | readonly [from: number, to: number],
  tuba: number,
  euphonium: Line,
  baritone: Line,
  mello: Line,
  trumpet: Line,
  lead: Line,
]

function section(tempo: number, ...passages: Passage[]) {
  return passages.map((passage) => ({ tempo, passage }))
}

export const score = [
  ...section(
    74,
    // The pickup begins in the previous bar. A falling third, then a reach up to B-flat.
    [2, 0.56, 29, 53, 58, [65, 65, 62, 65], 74, 0],
    [2, [0.56, 0.7], 34, 53, 58, 70, 74, 0],
    [2, [0.7, 0.62], 31, 50, 58, [70, 69, 67, 65], 74, 0],
    [2, 0.62, 39, 46, 55, [65, 67], 70, 0],
    [2, [0.62, 0.72], 39, 46, 55, [70, 70, 67, 65], 75, 0],
    [2, 0.72, 38, 53, 58, 62, [74, 70], 0],
    [2, [0.72, 0.82], 36, 51, 55, [63, 65, 67, 70], 75, 0],
    [2, [0.82, 0.68], 29, 48, [58, 57], 65, 72, [0, 77]],

    // Don't come home yet. Pass the call down an octave over a deceptive resolution.
    [4, [0.7, 0.87], 31, 46, [53, 53, 50, 53, 58, 58, 58, 58], 62, 70, 74],
    [2, [0.87, 0.73], 39, 46, 55, [67, 65], 70, 75],
    [2, [0.73, 0.58], 34, 46, 53, [62, 62, 60, 58], 70, 0]
  ),
  ...section(
    84,
    // Give the turn to the mello alone above the low brass, then answer it in the top voice.
    [2, 0.58, 31, 50, 58, [62, 65, 67, 70], [74, 0], 0],
    [2, [0.58, 0.66], 31, 50, 58, [70, 69, 67, 65], 0, 0],
    [2, 0.66, 39, 46, 55, [63, 67, 70, 72], 0, 0],
    [2, [0.66, 0.73], 39, 46, 55, [70, 72, 70, 67, 65, 67, 65, 63], [0, 75], 0],
    [4, [0.73, 0.81], 34, 53, 58, [62, 65], [70, 72, 74, 77, 77, 75, 74, 72], 0],
    [2, [0.81, 0.63], 29, 48, 57, [65, 69, 65, 60], 72, 77],
    [2, [0.63, 0.52], 31, 50, 58, 62, 70, 0],

    // A broad A-flat, then the low voices start walking back up to the dominant.
    [4, [0.58, 0.48], 32, 51, 60, [67, 67, 67, 63], 70, 0],
    [4, [0.48, 0.62], 39, [46, 46, 48, 51], 55, [63, 63, 65, 67], 70, 0],
    [2, [0.62, 0.68], 36, 51, 55, [67, 65, 63, 65], 70, 75],
    [2, [0.68, 0.77], 39, 51, 58, [67, 70, 72, 70], 75, 79],
    [2, [0.77, 0.88], 29, 48, 58, [65, 60], 72, 77],
    [2, [0.88, 0.73], 29, 48, 57, [65, 65, 63, 60], 72, 77]
  ),
  ...section(
    68,
    // Bring back the call in augmentation, then let the upper voices climb.
    [4, [0.81, 0.93], 34, 53, 58, [65, 62, 65, 70], 74, 77],
    [4, [0.93, 0.79], 31, 50, 58, [70, 70, 69, 67, 65, 67, 70, 67], 74, 82],
    [4, [0.79, 0.94], 39, 46, 55, [70, 70, 70, 67], 75, 79],
    [2, 0.94, 29, 48, 58, 65, 72, 77],
    [2, [0.94, 0.74], 29, 48, 57, [65, 60], 72, 77],

    // The high B-flat stays. The mello holds the fourth until it falls into the third.
    [3, [0.94, 0.74], 34, 53, 58, 63, 77, 82],
    [5, [0.74, 1.04], 34, 53, 58, 62, 77, 82],
    [2, [1.04, 0.82], 31, 50, 58, [62, 65], 74, 82],
    [2, [0.82, 0.68], 39, 46, 55, [70, 70, 67, 65], 75, 79]
  ),
  ...section(
    74,
    // Keep the F pedal through the loop. The bass resolves with the mello two beats into the repeat.
    [4, [0.68, 0.53], 36, 51, 55, [63, 63, 63, 60], 70, [75, 0]],
    [2, 0.53, 29, 48, [58, 57], [65, 63], 72, 0],
    [2, 0.56, 29, 53, 58, [62, 65, 70, 65], 74, 0]
  ),
]

// A darker pass lowers the third, sixth and seventh of B-flat together,
// including passing tones. Keep a common fifth instead of pitch-bending.
function minor(note: number) {
  const pitch = note % 12
  return pitch === 2 || pitch === 7 || pitch === 9 ? note - 1 : note
}

export type Cue = { notes: readonly number[]; level: number }

export function arrange([beats, dynamics, ...parts]: Passage, step: number, lift: number): Cue {
  const fraction = step / (beats * 4)
  const level = typeof dynamics === 'number' ? dynamics : dynamics[0] + (dynamics[1] - dynamics[0]) * fraction
  const notes = parts.map((line) => (typeof line === 'number' ? line : line[Math.floor(fraction * line.length)]))
  // On the bright side, let the split lead cap the B-flat and D voicing with a high F.
  if (lift > 0.18 && notes[2] === 58 && notes[4] === 74 && !notes[5]) notes[5] = 77
  return { level, notes: lift < -0.18 ? notes.map(minor) : notes }
}

// Small offsets in cents from equal temperament. Converge on pure
// thirds and fifths as the sound opens; never bend between scale degrees.
const cents = [0, 0, 4, 16, -14, -2, 0, 2, 0, -16, -4, -12]

export function intonation(note: number, root: number) {
  return cents[(note - root) % 12]
}

export class Phrase {
  private index = 0
  private beat = 0
  private step = -1
  tempo = score[0].tempo
  cue = arrange(score[0].passage, 0, 0)

  advance(seconds: number, lift: number, hold: boolean) {
    const pace = score[this.index].tempo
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
    const next = arrange(score[this.index].passage, step, lift)
    if (this.cue.level !== next.level || next.notes.some((note, i) => note !== this.cue.notes[i])) this.cue = next
  }
}
