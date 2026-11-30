// Offline only: node scripts/postcard/render.mjs /path/to/VSCO-2-CE
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

import { renderBrass } from './brass.mjs'
import { drawFrame, height, prepareScenes, width } from './scenes.mjs'
import { duration } from './score.mjs'

if (!process.argv[2]) throw new Error('Pass the directory containing the VSCO 2 CE Brass folder. See README.md.')
const output = (ext) => fileURLToPath(new URL(`../../public/postcards/long-way-home.${ext}`, import.meta.url))
const flags = ['-hide_banner', '-loglevel', 'error', '-y']
const { rate, pcm } = renderBrass(process.argv[2])
execFileSync(
  'ffmpeg',
  [
    ...flags,
    '-f',
    'f32le',
    '-ar',
    String(rate),
    '-ac',
    '2',
    '-i',
    'pipe:0',
    '-af',
    'highpass=f=42,volume=1.45',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-movflags',
    '+faststart',
    output('m4a'),
  ],
  { input: pcm }
)

const fps = 24
const scenes = await prepareScenes()
const frame = (i) => drawFrame(scenes, i / fps)
// Jacket art: the held silver instrument. Play opens out to the arc it came from.
await sharp(drawFrame(scenes, 3.75), { raw: { width, height, channels: 3 } })
  .resize(384, 252)
  .webp({ quality: 72 })
  .toFile(output('webp'))
const encoder = spawn(
  'ffmpeg',
  [
    ...flags,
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
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '27',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    output('mp4'),
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] }
)
function* frames() {
  for (let i = 0; i < duration * fps; i++) yield frame(i)
}
const [[status]] = await Promise.all([once(encoder, 'exit'), pipeline(Readable.from(frames()), encoder.stdin)])
if (status !== 0) throw new Error(`Video encoder exited with ${status}`)
