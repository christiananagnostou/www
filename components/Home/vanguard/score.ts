import cues from '../../../lib/home/vanguardCues.json'

const data = Uint8Array.from(atob(cues.data), (c) => c.charCodeAt(0))
export const duration = cues.duration

/** Three measurements of the edited performance, sampled on the same clock as the audio. */
export function phraseAt(seconds: number) {
  const t = ((seconds % duration) + duration) % duration
  const pos = t * cues.hz,
    i = Math.floor(pos) * 3,
    next = (i + 3) % data.length,
    f = pos % 1
  const read = (n: number) => (data[i + n] + (data[next + n] - data[i + n]) * f) / 255
  return { t, energy: read(0), pitch: read(1), attack: read(2) }
}
