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
    '-an',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '28',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    output('silent.mp4'),
  ],
  Buffer.concat(frames)
)
