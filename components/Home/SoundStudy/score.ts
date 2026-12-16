// Concert pitch, in beats and MIDI note numbers. Zero is a breath; ties carry
// across rows (and across the repeat). The last part is a split lead trumpet.
export type Cue = readonly [
  beats: number,
  level: number,
  root: number,
  tuba: number,
  euphonium: number,
  baritone: number,
  mello: number,
  trumpet: number,
  lead?: number,
]

const [C, D, Eb, F, G, Ab, Bb] = [0, 2, 3, 5, 7, 8, 10]

export const score: readonly Cue[] = [
  // First mello calls over an open fifth. Trumpets enter above the answer.
  [1.5, 0.54, Bb, 34, 53, 0, 65, 0],
  [0.5, 0.52, Bb, 34, 53, 58, 62, 0],
  [0.5, 0.55, Bb, 34, 53, 58, 65, 0],
  [1.5, 0.63, Bb, 34, 53, 58, 70, 74],
  [1.5, 0.64, G, 31, 50, 58, 69, 74],
  [0.5, 0.59, G, 31, 50, 58, 70, 74],
  [0.5, 0.58, G, 31, 50, 58, 69, 74],
  [0.5, 0.56, G, 31, 50, 58, 67, 74],
  [1, 0.57, G, 31, 50, 58, 65, 74],

  [2, 0.66, Eb, 39, 46, 55, 65, 74],
  [1, 0.72, Eb, 39, 46, 58, 67, 75],
  [1, 0.81, Eb, 39, 46, 60, 70, 75],
  [2, 0.84, F, 41, 48, 58, 67, 72, 77],
  [1, 0.77, F, 41, 48, 57, 65, 72, 77],
  [0.75, 0.65, F, 41, 48, 57, 63, 72],
  [0.25, 0.44, F, 41, 0, 0, 0, 0],
  [2.5, 0.98, Bb, 34, 53, 58, 62, 72, 77],
  [1, 0.66, Bb, 34, 53, 58, 62, 70, 77],
  [0.5, 0.5, Bb, 34, 0, 0, 0, 0],

  // Trade the figure with the low brass. The eighth notes dovetail.
  [1, 0.57, G, 31, 50, 58, 65, 70],
  [0.5, 0.52, G, 31, 46, 58, 65, 70],
  [0.5, 0.51, G, 31, 50, 58, 65, 70],
  [1, 0.54, G, 31, 53, 58, 67, 70],
  [1, 0.57, G, 31, 50, 58, 69, 74],
  [1.5, 0.61, C, 36, 51, 55, 70, 74],
  [0.5, 0.57, C, 36, 51, 58, 67, 74],
  [0.5, 0.57, C, 36, 51, 60, 63, 72],
  [0.5, 0.59, C, 36, 51, 58, 67, 72],
  [1, 0.63, C, 36, 51, 55, 70, 75],

  [1.5, 0.66, Eb, 34, 51, 55, 70, 75],
  [0.5, 0.67, Eb, 34, 51, 55, 67, 74],
  [0.5, 0.69, Eb, 34, 51, 55, 65, 72],
  [0.5, 0.72, Eb, 34, 51, 55, 67, 74],
  [1, 0.75, Eb, 34, 51, 55, 70, 75],
  [1.5, 0.76, F, 33, 53, 60, 69, 77],
  [0.5, 0.66, F, 33, 53, 60, 65, 75],
  [1, 0.61, D, 38, 45, 53, 65, 74],
  [0.75, 0.53, D, 38, 45, 53, 62, 72],
  [0.25, 0.43, D, 38, 45, 0, 0, 0],

  // Step into A-flat, then climb out in contrary motion.
  [2, 0.76, Ab, 32, 51, 60, 67, 70, 75],
  [1, 0.64, Ab, 32, 51, 60, 67, 72, 75],
  [1, 0.57, Ab, 32, 51, 56, 63, 72],
  [2, 0.54, Eb, 31, 46, 55, 63, 70],
  [1, 0.51, Eb, 31, 46, 55, 65, 70],
  [1, 0.54, Eb, 31, 46, 55, 67, 70],
  [1, 0.57, C, 36, 51, 55, 67, 72],
  [1, 0.63, C, 36, 51, 58, 67, 74],
  [1, 0.68, C, 36, 51, 60, 67, 75],
  [1, 0.75, C, 36, 51, 60, 70, 79],
  [2.5, 0.83, F, 41, 48, 58, 67, 72, 77],
  [1, 0.69, F, 41, 48, 57, 65, 72, 75],
  [0.5, 0.39, F, 0, 0, 0, 0, 0],

  // The opening call, now at full height. A suspended fourth resolves
  // inside the held trumpet octave before the line falls back to the pedal.
  [1.5, 0.86, Bb, 34, 53, 58, 65, 74, 77],
  [0.5, 0.79, Bb, 34, 53, 58, 62, 70, 74],
  [0.5, 0.83, Bb, 34, 53, 58, 65, 72, 77],
  [1.5, 0.9, Bb, 34, 53, 62, 70, 77, 82],
  [2, 0.86, G, 31, 50, 58, 69, 74, 79],
  [1, 0.83, G, 31, 50, 58, 67, 74, 77],
  [1, 0.86, G, 31, 50, 58, 70, 74, 79],
  [2, 0.92, Eb, 39, 46, 55, 70, 75, 79],
  [1.75, 0.96, F, 41, 48, 57, 67, 75, 81],
  [0.25, 0.65, F, 0, 0, 0, 0, 0],
  [2, 1, Bb, 34, 53, 58, 63, 77, 82],
  [3.5, 0.95, Bb, 34, 53, 58, 62, 77, 82],
  [1, 0.84, Bb, 34, 53, 58, 62, 72, 77],
  [1, 0.72, Bb, 34, 53, 58, 62, 70, 77],
  [0.5, 0.52, Bb, 34, 0, 0, 0, 0],

  [3, 0.62, Eb, 34, 51, 55, 65, 70],
  [1, 0.51, Eb, 34, 51, 55, 63, 70],
  [2, 0.43, Bb, 34, 53, 58, 62, 0],
  [2, 0.36, Bb, 34, 53, 58, 0, 0],
]

// Small offsets in cents from equal temperament. Converge on pure
// thirds and fifths as the sound opens; never bend between scale degrees.
const cents = [0, 0, 4, 16, -14, -2, 0, 2, 0, -16, -4, -12]

export function intonation(note: number, root: number) {
  return cents[(note - root) % 12]
}

export class Phrase {
  private index = 0
  private beat = 0
  private next: number = score[0][0]
  tempo = 74

  get cue() {
    return score[this.index]
  }

  advance(seconds: number, reach: number, hold: boolean) {
    // The faster middle and broad final statement are written into the piece.
    const pace = this.beat < 20 ? 74 : this.beat < 52 ? 86 : 68
    this.tempo += (pace + reach * 12 - this.tempo) * (1 - Math.exp(-seconds * 2))
    if (hold && this.cue[3]) return
    this.beat += (seconds * this.tempo) / 60
    while (this.beat >= this.next) {
      this.index = (this.index + 1) % score.length
      if (!this.index) {
        this.beat -= this.next
        this.next = 0
      }
      this.next += this.cue[0]
    }
  }
}
