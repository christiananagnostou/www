// Concert pitches. The first mello carries the tune; the trumpet answers it only on the way home.
export const secondsPerBeat = 0.75
export const duration = 32 * secondsPerBeat
export const clamp = (n) => Math.max(0, Math.min(1, n))
export const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
export const sceneBeats = [0, 4, 10, 16, 25]

// Starting beat, length, pitch. This is a new eight-bar phrase, not a transcription.
export const melody = [
  [0.12, 1.85, 62],
  [2.1, 0.66, 65],
  [2.83, 1.05, 67],
  [4, 2.4, 72],
  [6.48, 1.36, 70],
  [8.04, 1.36, 65],
  [9.55, 0.42, 67],
  [10, 2.55, 68],
  [12.65, 0.93, 67],
  [13.7, 1.72, 63],
  [16.08, 1.35, 65],
  [17.52, 0.49, 68],
  [18.12, 1.58, 70],
  [20.02, 0.86, 72],
  [21.04, 1.72, 74],
  [22.82, 1.06, 72],
  [24, 1.92, 70],
  [26.08, 0.93, 65],
  [27.11, 3.73, 67],
]
// Contra, baritone, second mello. The euphoniums connect these held notes; trumpets answer above.
const changes = [
  [0, 39, 46, 58],
  [4, 44, 51, 60],
  [8, 43, 50, 58],
  [10, 36, 51, 55],
  [13.5, 44, 51, 60],
  [16, 41, 48, 56],
  [18, 46, 53, 60],
  [20, 38, 53, 58],
  [22, 36, 51, 55],
  [24, 44, 51, 60],
  [27, 39, 46, 58],
]
export const notes = melody.map(([beat, length, pitch]) => ({ part: 'mello', beat, length, pitch }))
for (const [i, [beat, ...pitches]] of changes.entries()) {
  const end = changes[i + 1]?.[0] ?? 31.15
  for (const [j, part] of ['contra', 'bari', 'inner'].entries()) {
    const entrance = i === 0 ? [1.35, 2.07, 3.2][j] : 0
    notes.push({ part, beat: beat + entrance, length: end - beat - entrance - 0.09, pitch: pitches[j] })
  }
}
for (const [beat, length, pitch] of [
  [12, 1.3, 63],
  [14, 1.5, 65],
  [20.9, 1, 65],
  [22.1, 1.7, 67],
  [24.05, 2.84, 68],
  [27.1, 3.85, 65],
]) {
  notes.push({ part: 'trumpet', beat, length, pitch })
}
for (const [beat, length, pitch] of [
  [5.5, 2.3, 55],
  [8, 1.55, 53],
  [10.2, 3.14, 58],
  [14, 1.6, 55],
  [16.1, 1.75, 51],
  [18.15, 1.64, 55],
  [20, 1.8, 57],
  [22.05, 1.8, 58],
  [24, 2.85, 55],
  [27.16, 3.78, 51],
]) {
  notes.push({ part: 'euph', beat, length, pitch })
}

// A common breath for the desks and the camera. The actual melodic note also sets the camera's eyeline.
const dynamics = [
  [0, 0.43],
  [3, 0.58],
  [6, 0.89],
  [9.5, 0.55],
  [12, 0.77],
  [15.8, 0.47],
  [19, 0.74],
  [22, 1],
  [24, 0.79],
  [28.5, 0.87],
  [31, 0.55],
  [32, 0.4],
]
export function breath(beat) {
  const i = dynamics.findIndex(([b]) => b > beat)
  if (i < 0) return dynamics.at(-1)[1]
  if (!i) return dynamics[0][1]
  const [b, value] = dynamics[i - 1]
  return value + (dynamics[i][1] - value) * ease((beat - b) / (dynamics[i][0] - b))
}

export function melodicLift(beat) {
  const i = melody.findLastIndex(([b]) => b <= beat)
  if (i < 1) return 0
  const [b, , pitch] = melody[i]
  const last = melody[i - 1][2]
  return (last + (pitch - last) * ease((beat - b) / 0.65) - melody[0][2]) / 12
}
