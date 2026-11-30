import cues from '../../../lib/home/vanguardCues.json' with { type: 'json' }

const data = Uint8Array.from(atob(cues.data), (c) => c.charCodeAt(0))
export const duration = cues.duration
const frames = data.length / 2

/** A periodic cubic B-spline: even the speed and acceleration match across cue and loop boundaries. */
export function phraseAt(seconds: number) {
  const t = ((seconds % duration) + duration) % duration
  const pos = (t / duration) * frames,
    i = Math.floor(pos),
    f = pos - i,
    g = 1 - f
  const a = g ** 3,
    b = 4 - 6 * f ** 2 + 3 * f ** 3,
    c = 4 - 6 * g ** 2 + 3 * g ** 3,
    d = f ** 3
  const read = (n: number) =>
    (a * data[((i + frames - 1) % frames) * 2 + n] +
      b * data[i * 2 + n] +
      c * data[((i + 1) % frames) * 2 + n] +
      d * data[((i + 2) % frames) * 2 + n]) /
    (6 * 255)
  return { t, energy: read(0), pitch: read(1) }
}
