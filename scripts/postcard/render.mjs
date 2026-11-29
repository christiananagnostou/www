// Optional asset recipe: node scripts/postcard/render.mjs (requires ffmpeg, never runs in the site build).
// points.png is the four-pose coordinate map from the earlier homepage grove, commit 05bf452.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const output = (ext) => fileURLToPath(new URL(`../../public/postcards/marble-to-redwoods.${ext}`, import.meta.url))
const encode = (args, input) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { input })
const seconds = 12
const clamp = (n) => Math.max(0, Math.min(1, n))
const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))

// Marble: individual strikes with short reflections. Gravel: the same percussive idea,
// gradually finer and denser, with the slight pulse of tires rolling over uneven ground.
function compose() {
  const rate = 44100
  const signal = new Float32Array(seconds * rate)
  let seed = 1977
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const tau = 2 * Math.PI
  for (const [index, onset] of [0.2, 0.94, 1.77, 2.38, 3.14, 3.72, 4.65].entries()) {
    const pitch = [544, 681, 455, 598][index % 4]
    for (const [delay, gain] of [
      [0, 1],
      [0.063, 0.19],
      [0.128, 0.08],
    ]) {
      const offset = Math.floor((onset + delay) * rate)
      for (let i = 0; i < rate / 3; i++) {
        const t = i / rate
        const tap =
          Math.sin(tau * pitch * t) * Math.exp(-36 * t) + 0.36 * Math.sin(tau * pitch * 2.71 * t) * Math.exp(-63 * t)
        signal[offset + i] += gain * (0.6 - index * 0.049) * Math.min(1, t * 1200) * tap
      }
    }
  }
  for (let onset = 1.25; onset < seconds;) {
    const rolling = ease((onset - 1.25) / 5)
    const rateOfGrains = 5 + 180 * rolling * (0.83 + 0.17 * Math.sin(onset * 6.8))
    onset += -Math.log(1 - random()) / rateOfGrains
    const offset = Math.floor(onset * rate)
    const length = Math.round((0.008 + 0.036 * random()) * rate)
    const gain = (0.035 + 0.36 * random() ** 2) * (0.3 + 0.7 * rolling)
    const pitch = 180 + random() * 1010
    let grain = 0
    for (let i = 0; i < length && offset + i < signal.length; i++) {
      grain = grain * 0.57 + (random() - 0.5) * 0.86
      const envelope = Math.min(1, i / 11) * Math.exp((-4.5 * i) / length)
      signal[offset + i] += gain * envelope * (grain + 0.38 * Math.sin((tau * pitch * i) / rate))
    }
  }
  for (let i = 0; i < signal.length; i++) signal[i] *= ease((seconds - i / rate) / 1.3)
  encode(
    [
      '-f',
      'f32le',
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-i',
      'pipe:0',
      '-af',
      'loudnorm=I=-22:TP=-3:LRA=8',
      '-ar',
      String(rate),
      '-c:a',
      'aac',
      '-b:a',
      '56k',
      '-movflags',
      '+faststart',
      output('m4a'),
    ],
    Buffer.from(signal.buffer)
  )
}

const width = 384,
  height = 252,
  fps = 24
const poses = await sharp(fileURLToPath(new URL('./points.png', import.meta.url)))
  .raw()
  .toBuffer()
const stride = poses.length / 4
// Later poses store bytewise deltas so stationary points cost almost nothing in the map.
for (let i = stride; i < poses.length; i++) poses[i] ^= poses[i - stride]

function plate(time) {
  const phase = ease((time - 1) / 3.2) + ease((time - 4.5) / 3.5) + ease((time - 8.6) / 2.2)
  const from = Math.min(2, Math.floor(phase)) * stride
  const mix = phase - from / stride
  const coord = (i) => poses[from + i] * (1 - mix) + poses[from + stride + i] * mix
  const pixels = Buffer.alloc(width * height * 3, 20)
  for (let i = 0; i < stride; i += 3) {
    const u = coord(i) / 255,
      v = coord(i + 1) / 255
    const x = 2 + u * (width - 4),
      y = 2 + v * (height - 4)
    const tone = coord(i + 2) / 15
    const edge = 0.45 + 0.55 * clamp(Math.min(u, 1 - u, v, 1 - v) * 14)
    const radius = 0.66 + tone * 0.65
    for (let py = Math.floor(y - radius); py <= Math.ceil(y + radius); py++) {
      for (let px = Math.floor(x - radius); px <= Math.ceil(x + radius); px++) {
        const ink = clamp(radius + 0.4 - Math.hypot(px - x, py - y)) * tone * edge
        const p = (py * width + px) * 3
        pixels[p] = Math.max(pixels[p], 20 + ink * (208 - phase * 12))
        pixels[p + 1] = Math.max(pixels[p + 1], 20 + ink * (196 - phase * 3))
        pixels[p + 2] = Math.max(pixels[p + 2], 20 + ink * (177 - phase * 3))
      }
    }
  }
  return pixels
}

compose()
await sharp(plate(0), { raw: { width, height, channels: 3 } })
  .webp({ quality: 82 })
  .toFile(output('webp'))
const frames = Array.from({ length: seconds * fps }, (_, frame) => plate(frame / fps))
encode(
  [
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    '-s',
    `${width}x${height}`,
    '-r',
    String(fps),
    '-i',
    'pipe:0',
    '-i',
    output('m4a'),
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '28',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    output('mp4'),
  ],
  Buffer.concat(frames)
)
