import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

import { panFor } from './arc.mjs'
import { breath, clamp, duration, notes, secondsPerBeat } from './score.mjs'

const rate = 32000
// VSCO CE names middle C "C3" (MIDI 60). Individual dry notes only; no performance loops.
const banks = {
  horn: [
    'F Horn/sus/MOHorn_sus_@_v2_1.wav',
    [
      [50, 'D2'],
      [57, 'A2'],
      [60, 'C3'],
    ],
  ],
  tuba: [
    'Tuba/sus/Tuba3_sus_@_v2_rr1_Mid.wav',
    [
      [41, 'F1'],
      [46, 'A#1'],
    ],
  ],
  bone: [
    'Tenor Trombone/sus/tenortbn_sus_@_v2_1.wav',
    [
      [46, 'A#1'],
      [53, 'F2'],
      [60, 'C3'],
    ],
  ],
  soft: [
    'Trumpet/sus/Sum_SHTrumpet_sus_@_v1_rr1.wav',
    [
      [63, 'D#3'],
      [67, 'G3'],
      [70, 'A#3'],
      [74, 'D4'],
    ],
  ],
  bright: [
    'Trumpet/sus/Sum_SHTrumpet_sus_@_v3_rr1.wav',
    [
      [63, 'D#3'],
      [67, 'G3'],
      [70, 'A#3'],
      [74, 'D4'],
    ],
  ],
}
// Pan is from the conductor's side. Horn body plus a quieter forward-facing edge voices the modeled first mello.
// Each entry is [bank, level, spread within the section, tuning in cents, entrance offset in seconds].
const desks = {
  mello: [
    ['horn', 0.9, 0, -2, 0],
    ['soft', 0.5, 0.02, 2, 0.01],
    ['bright', 0.17, -0.02, -3, 0.023],
  ],
  inner: [
    ['horn', 0.43, -0.05, 3, 0.022],
    ['soft', 0.15, 0.04, -3, 0.04],
  ],
  contra: [
    ['tuba', 0.63, -0.04, -2, 0.023],
    ['tuba', 0.36, 0.05, 3, 0.045],
  ],
  euph: [
    ['horn', 0.27, -0.025, 1, 0.02],
    ['bone', 0.22, 0.035, -2, 0.034],
  ],
  bari: [
    ['bone', 0.41, -0.04, 2, 0.013],
    ['bone', 0.27, 0.04, -4, 0.037],
  ],
  trumpet: [
    ['soft', 0.35, -0.04, 0, 0.025],
    ['bright', 0.12, 0.04, 3, 0.049],
  ],
}

export function renderBrass(sampleRoot) {
  const samples = new Map()
  const frames = Math.round(duration * rate)
  const stereo = new Float32Array(frames * 2)
  const expression = Float32Array.from({ length: Math.ceil(duration * 100) + 1 }, (_, i) =>
    breath(i / 100 / secondsPerBeat)
  )
  function sample(file) {
    if (samples.has(file)) return samples.get(file)
    const data = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', join(sampleRoot, 'Brass', file), '-ac', '1', '-ar', String(rate), '-f', 'f32le', 'pipe:1'],
      { maxBuffer: 16e6 }
    )
    let pcm = new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4)
    let first = 0
    while (first < pcm.length && Math.abs(pcm[first]) < 0.011) first++
    pcm = pcm.subarray(Math.max(0, first - Math.round(0.018 * rate)))
    const reference = pcm.subarray(Math.floor(rate * 0.24), Math.floor(rate * 0.7))
    const rms = Math.sqrt(reference.reduce((sum, v) => sum + v * v, 0) / reference.length)
    const item = { pcm, gain: 0.12 / Math.max(0.012, rms) }
    samples.set(file, item)
    return item
  }
  for (const { beat, length, pitch, part } of notes) {
    const center = panFor(part)
    for (const [bank, level, spread, cents, delay] of desks[part]) {
      const pan = center + spread
      const [template, roots] = banks[bank]
      const [root, name] = roots.reduce((a, b) => (Math.abs(pitch - a[0]) <= Math.abs(pitch - b[0]) ? a : b))
      const { pcm, gain } = sample(template.replace('@', name))
      const speed = 2 ** ((pitch - root + cents / 100) / 12)
      const start = Math.round((beat * secondsPerBeat + delay) * rate)
      const count = Math.min(frames - start, Math.floor(length * secondsPerBeat * rate))
      const left = Math.sqrt((1 - pan) / 2),
        right = Math.sqrt((1 + pan) / 2)
      // If a very high note outlasts the sustain, overlap two periods of the sample instead of clicking at a loop edge.
      const loop = Math.floor(pcm.length * 0.39),
        seam = Math.floor(pcm.length * 0.78),
        cross = Math.floor(0.08 * rate)
      let position = 0
      for (let i = 0; i < count; i++, position += speed) {
        if (position >= seam + cross) position -= loop
        const at = Math.floor(position),
          frac = position - at
        let value = pcm[at] + (pcm[at + 1] - pcm[at]) * frac
        if (at >= seam) value += (pcm[at - loop] - value) * clamp((at - seam) / cross)
        const phrasing = expression[Math.floor(((start + i) * 100) / rate)]
        const envelope = Math.min(1, i / (rate * 0.024), (count - i) / (rate * (beat >= 27 ? 0.34 : 0.093)))
        const gainAtNote = bank === 'bright' ? phrasing ** 2 : phrasing
        const s = value * gain * level * gainAtNote * envelope
        stereo[2 * (start + i)] += s * left
        stereo[2 * (start + i) + 1] += s * right
      }
    }
  }
  // Sparse early reflections, not a concert-hall tail. Leave the last release and a little air.
  const dry = stereo.slice()
  for (const [delay, amount] of [
    [0.031, 0.091],
    [0.057, 0.067],
    [0.109, 0.048],
    [0.189, 0.029],
    [0.319, 0.015],
  ]) {
    const offset = Math.round(rate * delay) * 2
    for (let i = offset; i < stereo.length; i++) stereo[i] += dry[(i - offset) ^ 1] * amount
  }
  return { rate, pcm: Buffer.from(stereo.buffer) }
}
