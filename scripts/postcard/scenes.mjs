import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

import { arc, soloSeat } from './arc.mjs'
import { breath, clamp, ease, melodicLift, sceneBeats, secondsPerBeat } from './score.mjs'

export const width = 448
export const height = 294
const count = 4096
const paper = 20 // --dark-bg
const palettes = [
  [208, 200, 178],
  [224, 226, 228],
  [218, 209, 193],
  [190, 198, 186],
  [185, 199, 174],
]
const noise = (n) => {
  const x = Math.sin(n * 78.233 + 12.9898) * 43758.5453
  return x - Math.floor(x)
}

const file = (name) => new URL(name, import.meta.url)

function hornArc() {
  const players = arc
    .map(({ name, radius, solo, angle, x, y }) => {
      const size = 0.73 + 0.37 * (1 - Math.cos(angle))
      const lean = -8 * Math.sin(angle)
      return `<g transform="translate(${x} ${y}) scale(${size})">
      <ellipse cx="0" cy="47" rx="8.2" ry="1.6" fill="#393939"/>
      <path d="M-5 22 L-6 42 L-9 46 L-4 46 L0 32 L3 45 L9 45 L6 41 L5 21Z" fill="#5e5e5e"/>
      <path d="M-3 -3 L-8 1 Q-10 4 -10 9 L-6 11 L-5 24 Q0 27 6 24 L7 11 Q12 9 11 5 L8 0 L3 -3Z" fill="#777"/>
      <path d="M-6 6 L5 17 M-6 21 Q0 23 6 21" fill="none" stroke="#aaa" stroke-width="1.1"/>
      <ellipse cx="-1" cy="-8" rx="4.2" ry="5.2" fill="#818181"/>
      <path d="M-6 8 l-4 -6 8 -6 M7 8 l5 -6 -7 -4" fill="none" stroke="#b0b0b0" stroke-width="1.7"/>
      ${name === 'contra' ? '<path d="M-4 3 Q-10 10 -14 5 Q-18 -1 -13 -14" fill="none" stroke="#909090" stroke-width="3"/>' : ''}
      <g transform="translate(${lean + (name === 'contra' ? -8 : 0)} ${name === 'contra' ? -13 : -1})"><ellipse rx="${radius * Math.cos(angle * 0.65)}" ry="${radius}" fill="${solo ? '#945b2c' : '#424242'}" stroke="${solo ? '#ffb667' : '#bababa'}" stroke-width="${solo ? 3.2 : 1.6}"/>
      <ellipse rx="${radius * 0.43}" ry="${radius * 0.46}" fill="${solo ? '#b97535' : '#292929'}"/></g>
    </g>`
    })
    .join('')
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 315">
    <path d="M12 225 Q239 91 468 225 M31 243 Q240 129 449 243" stroke="#555" fill="none" stroke-width="1.15" stroke-dasharray="4 6"/>
    ${players}<path d="M196 291 L209 273 L265 273 L277 291 M209 273 L209 281 M265 273 L265 281" fill="none" stroke="#494949" stroke-width="1.9"/>
  </svg>`)
}

// Keep neighboring dots near one another across cuts; a space-filling curve prevents a random particle cloud.
function order({ x, y }) {
  let a = Math.floor(clamp(x) * 255),
    b = Math.floor(clamp(y) * 255),
    key = 0
  for (let s = 128; s; s >>= 1) {
    const rx = +!!(a & s),
      ry = +!!(b & s)
    key += s * s * ((3 * rx) ^ ry)
    if (!ry) {
      if (rx) {
        a = 255 - a
        b = 255 - b
      }
      ;[a, b] = [b, a]
    }
  }
  return key
}
const ordered = (points) => points.map((p) => ({ ...p, key: order(p) })).toSorted((a, b) => a.key - b.key)

async function stipple(svg) {
  const w = 480,
    h = 315
  const rgb = await sharp(svg).resize(w, h).flatten({ background: '#000000' }).removeAlpha().raw().toBuffer()
  const mass = new Float64Array(w * h)
  let total = 0
  for (let p = 0; p < mass.length; p++) {
    const value = Math.max(rgb[3 * p], rgb[3 * p + 1], rgb[3 * p + 2]) / 255
    total += value ** 1.12
    mass[p] = total
  }
  let p = 0
  return ordered(
    Array.from({ length: count }, (_, i) => {
      const threshold = (total * (i + noise(i + 17))) / count
      while (mass[p] < threshold) p++
      const [r, g, b] = rgb.subarray(p * 3, p * 3 + 3)
      return {
        x: ((p % w) + noise(i + 25)) / w,
        y: (Math.floor(p / w) + noise(i + 39)) / h,
        ink: Math.sqrt(Math.max(r, g, b) / 255),
        gold: clamp((r - b) / 85),
        wheel: b > r + 22,
      }
    })
  )
}

export async function prepareScenes() {
  // The colonnade and last grove come from the earlier portfolio point study (commit 05bf452).
  const atlas = await sharp(await readFile(file('./points.png')))
    .raw()
    .toBuffer()
  const stride = count * 3
  for (let i = stride; i < atlas.length; i++) atlas[i] ^= atlas[i - stride]
  const pose = (index) =>
    ordered(
      Array.from({ length: count }, (_, i) => {
        const j = index * stride + i * 3
        return { x: atlas[j] / 255, y: atlas[j + 1] / 255, ink: atlas[j + 2] / 15, gold: 0 }
      })
    )
  const horn = await readFile(file('./mellophone.svg'))
  const silver = await sharp(horn).resize(width, height).flatten({ background: '#000000' }).greyscale().raw().toBuffer()
  const etching = []
  for (let i = 0; i < silver.length; i++) {
    if (silver[i] > 18) etching.push({ x: (i % width) / width, y: Math.floor(i / width) / height, value: silver[i] })
  }
  const poses = [
    await stipple(hornArc()),
    await stipple(horn),
    pose(0),
    await stipple(await readFile(file('./levee.svg'))),
    pose(3),
  ]
  return { poses, etching }
}

export function drawFrame({ poses: scenes, etching }, seconds) {
  const beat = seconds / secondsPerBeat,
    lift = melodicLift(beat),
    energy = breath(beat)
  // Each arrival lands on a score entrance. The last chord holds the grove rather than restarting the film.
  const next = sceneBeats.findIndex((b) => b > beat)
  const from = next < 0 ? scenes.length - 1 : next - 1,
    to = Math.min(scenes.length - 1, from + 1)
  const mix = from === to ? 0 : clamp(1 - (sceneBeats[to] - beat) / (to === 1 ? 1.65 : 2.5))
  const pixels = Buffer.alloc(width * height * 3, paper)
  const spin = -(beat - 15) * 0.5,
    co = Math.cos(spin),
    si = Math.sin(spin)
  const position = (p, scene) => {
    let { x, y } = p
    if (p.wheel) {
      const [cx, cy, rx, ry] = x * 480 < 102 ? [60, 231, 30, 37.7] : [158, 222, 37.2, 48.75]
      const u = (x * 480 - cx) / rx,
        v = (y * 315 - cy) / ry
      x = (cx + (u * co - v * si) * rx) / 480
      y = (cy + (u * si + v * co) * ry) / 315
    }
    if (scene === 0) {
      // Push toward the warm bell as its pickup turns into the first full chord.
      const lens = 1 + 0.19 * ease((beat - 0.7) / 3)
      x = soloSeat.x / 480 + (x - soloSeat.x / 480) * lens
      y = soloSeat.y / 315 + (y - soloSeat.y / 315) * lens
    }
    // Differential parallax: the nearby levee moves under the rider; the distant bridge stays level.
    const depth = scene === 3 ? clamp((y - 0.3) / 0.7) : 0.2 + 0.8 * Math.abs(x - 0.5) * 2
    const approach = 1 + (scene === 3 ? 0.035 : 0.018) * energy * depth
    return [(x - 0.5) * approach + 0.5 + 0.007 * depth * lift, (y - 0.5) * approach + 0.5 - 0.016 * depth * lift]
  }
  // A faint silver underprint keeps the pistons and nested slides connected at postcard scale.
  const engraving = 0.36 * ease(((from === 1 ? 1 - mix : to === 1 ? mix : 0) - 0.67) / 0.33)
  if (engraving > 0)
    for (const mark of etching) {
      const [x, y] = position(mark, 1)
      const at = (Math.round(y * height) * width + Math.round(x * width)) * 3
      pixels.fill(paper + mark.value * engraving, at, at + 3)
    }
  for (let i = 0; i < count; i++) {
    const a = scenes[from][i],
      b = scenes[to][i]
    const t = ease((mix - 0.115 * (1 - a.y)) / 0.885)
    const [ax, ay] = position(a, from),
      [bx, by] = t ? position(b, to) : [ax, ay]
    const x = (ax + (bx - ax) * t) * width,
      y = (ay + (by - ay) * t - 0.02 * Math.sin(t * Math.PI)) * height
    if (x < 2 || x >= width - 2 || y < 2 || y >= height - 2) continue
    const gold = a.gold + (b.gold - a.gold) * t
    const ink = (a.ink + (b.ink - a.ink) * t) * (0.88 + 0.12 * energy)
    const radius = 0.61 + ink * 0.85 + gold * 0.3
    const base = palettes[from],
      dest = palettes[to]
    const pigment = base.map((v, j) => (v + (dest[j] - v) * t) * (1 - gold) + [255, 180, 92][j] * gold - paper)
    const edge = 0.4 + 0.6 * clamp(Math.min(x / width, 1 - x / width, y / height, 1 - y / height) * 19)
    for (let py = Math.floor(y - radius); py <= Math.ceil(y + radius); py++) {
      for (let px = Math.floor(x - radius); px <= Math.ceil(x + radius); px++) {
        const light = clamp(radius + 0.45 - Math.hypot(px - x, py - y)) * ink * edge
        const offset = (py * width + px) * 3
        for (let j = 0; j < 3; j++) pixels[offset + j] = Math.max(pixels[offset + j], paper + light * pigment[j])
      }
    }
  }
  return pixels
}
