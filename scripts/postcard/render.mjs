// Offline only. Rendering the film does not require or change the optional score.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

import { renderBrass } from './brass.mjs'
import { duration } from './camera.mjs'
import { drawFrame, fps, height, makeSet, width } from './scenes.mjs'

const output = (name) => fileURLToPath(new URL(`../../public/postcards/${name}`, import.meta.url))
const flags = ['-hide_banner', '-loglevel', 'error', '-y']
if (process.argv[2]) {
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
      output('brass.m4a'),
    ],
    { input: pcm }
  )
}
const scenes = makeSet()
const frameCount = duration * fps
const frame = (i) => drawFrame(scenes, i / fps)
// Match the first moving frame, but give the still-only experience its own portrait.
for (const [name, seconds] of [
  ['horn-arc', 0],
  ['aussie', 7.2],
]) {
  await sharp(drawFrame(scenes, seconds), { raw: { width, height, channels: 3 } })
    .resize(384, 240)
    .webp({ quality: 72 })
    .toFile(output(name + '.webp'))
}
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
    '-an',
    '-vf',
    'scale=384:240:flags=lanczos',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '29.5',
    // Match the fine paper grain across the native loop; otherwise the first keyframe can flash sharper.
    '-force_key_frames',
    String((frameCount - 9) / fps),
    '-x264-params',
    `zones=0,8,q=15/${frameCount - 9},${frameCount - 1},q=15`,
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    output('horn-arc.mp4'),
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] }
)
function* frames() {
  for (let i = 0; i < frameCount; i++) yield frame(i)
}
const [[status]] = await Promise.all([once(encoder, 'exit'), pipeline(Readable.from(frames()), encoder.stdin)])
if (status !== 0) throw new Error(`Video encoder exited with ${status}`)
