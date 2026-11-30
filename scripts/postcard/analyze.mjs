import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Analysis runs once, on the edited performance, not on a visitor's device.
export const rate = 12000
const hz = 12,
  windowSize = 2048,
  first = 55,
  last = 86
const bound = (v) => Math.max(0, Math.min(1, v))
const percentile = (sorted, q) => sorted[Math.floor((sorted.length - 1) * q)]

export function analyze(samples) {
  const hop = rate / hz,
    n = Math.round(samples.length / hop),
    bands = last - first + 25
  const coeff = Array.from(
    { length: bands },
    (_, i) => 2 * Math.cos((2 * Math.PI * 440 * 2 ** ((first + i - 69) / 12)) / rate)
  )
  const window = Float64Array.from(
    { length: windowSize },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (windowSize - 1))
  )
  const input = new Float64Array(windowSize),
    trace = [],
    previous = new Float64Array(bands)
  const notes = last - first + 1,
    parents = new Uint8Array(n * notes)
  let scores = new Float64Array(notes)
  for (let t = 0; t < n; t++) {
    let rms = 0
    for (let i = 0; i < windowSize; i++) {
      const sample = samples[(t * hop + i - windowSize / 2 + samples.length) % samples.length]
      input[i] = sample * window[i]
      rms += input[i] ** 2
    }
    const spectrum = coeff.map((c) => {
      let a = 0,
        b = 0
      for (const x of input) {
        const next = x + c * a - b
        b = a
        a = next
      }
      return Math.sqrt(Math.max(0, a * a + b * b - c * a * b)) / windowSize
    })
    const flux = spectrum.reduce((s, e, i) => s + Math.max(0, e - previous[i]), 0)
    previous.set(spectrum)
    // A harmonic-salience path, not a spectral centroid. Prefer an upper voice that
    // survives adjacent windows; a bright overtone by itself isn't a new melody note.
    const next = new Float64Array(notes)
    const salience = Array.from(
      { length: notes },
      (_, i) => (spectrum[i] + 0.6 * spectrum[i + 12] + 0.32 * spectrum[i + 19]) * (1 + (0.5 * i) / notes)
    )
    const strongest = Math.max(0.0001, ...salience)
    for (let k = 0; k < notes; k++) {
      let from = k,
        best = scores[k]
      for (let j = 0; j < notes; j++) {
        const change = scores[j] - (j === k ? 0 : 0.24 + Math.min(12, Math.abs(j - k)) * 0.07)
        if (change > best) {
          best = change
          from = j
        }
      }
      next[k] = best + salience[k] / strongest
      parents[t * notes + k] = from
    }
    scores = next
    trace.push({ level: 10 * Math.log10(Math.max(1e-9, rms / windowSize)), flux, note: 0 })
  }
  let k = scores.indexOf(Math.max(...scores))
  for (let t = n - 1; t >= 0; t--) {
    trace[t].note = first + k
    k = parents[t * notes + k]
  }
  const levels = trace.map((s) => s.level).toSorted((a, b) => a - b),
    attacks = trace.map((s) => s.flux).toSorted((a, b) => a - b)
  const floor = percentile(levels, 0.04),
    ceiling = percentile(levels, 0.96),
    peak = percentile(attacks, 0.95)
  // Circular smoothing: the last sample is a neighbor of the first, not a reset.
  const raw = trace.map(({ level, note, flux }) => [
    0.35 * bound((level + 46) / 31) + 0.65 * bound((level - floor) / Math.max(2.5, ceiling - floor)),
    bound((note - first) / (last - first)),
    bound(flux / Math.max(0.001, peak)),
  ])
  const bytes = Buffer.alloc(n * 3)
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++) {
      const weights = c === 2 ? [1, 2, 1] : [1, 3, 4, 3, 1]
      const value = weights.reduce((s, w, j) => s + w * raw[(i + j - (weights.length >> 1) + n) % n][c], 0)
      bytes[i * 3 + c] = Math.round((255 * value) / (weights.length === 3 ? 4 : 12))
    }
  return { hz, duration: samples.length / rate, data: bytes.toString('base64') }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2)
  if (!input || !output) throw new Error('Usage: node scripts/postcard/analyze.mjs EDITED_AUDIO OUTPUT.json')
  const pcm = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', input, '-ac', '1', '-ar', String(rate), '-f', 'f32le', 'pipe:1'],
    { maxBuffer: 32 * 1024 * 1024 }
  )
  // AAC may have encoder padding after the container duration.
  const seconds = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input])
  )
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, Math.min(pcm.byteLength / 4, Math.round(seconds * rate)))
  writeFileSync(output, JSON.stringify(analyze(samples), null, 2) + '\n')
}
