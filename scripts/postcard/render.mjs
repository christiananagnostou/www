import { createHash } from 'node:crypto'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

import { renderBrass } from './brass.mjs'
import { duration, fps, height, width } from './camera.mjs'
import { frame, prepare, source } from './photograph.mjs'

const credit = source.title + ' by ' + source.author + ' (CC BY 2.0)'
const adaptation = source.page + ' · ' + source.license + ' · Adapted: crop, monochrome, selective red and motion.'
const output = (name) => fileURLToPath(new URL('../../public/postcards/' + name, import.meta.url))
const flags = ['-hide_banner', '-loglevel', 'error', '-y']
const [input, bank] = process.argv.slice(2)
if (input === '--audio' && bank) {
  const { rate, pcm } = renderBrass(bank)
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
} else {
  if (!input || bank || input === '--audio')
    throw new Error('Pass the original SCV 2009 photograph, or --audio /path/to/VSCO-2-CE. See README.md.')
  const original = await readFile(input)
  if (createHash('sha256').update(original).digest('hex') !== source.sha256)
    throw new Error('Unexpected source photograph. The pinned original is ' + source.original)
  const print = await prepare(original),
    count = duration * fps
  for (const [name, time] of [
    ['horn-arc', 0],
    ['aussie', 10.5],
  ]) {
    await sharp(frame(print, time), { raw: { width, height, channels: 3 } })
      .resize({ width: 576 })
      .withExif({ IFD0: { Artist: source.author, Copyright: credit, ImageDescription: adaptation } })
      .webp({ quality: 73 })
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
      width + 'x' + height,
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
      // Give both ends the same grain fidelity so restarting does not snap back to a sharper print.
      '-force_key_frames',
      String((count - 5) / fps),
      '-x264-params',
      `zones=0,4,q=24/${count - 5},${count - 1},q=24`,
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-metadata',
      'artist=' + source.author,
      '-metadata',
      'copyright=' + credit,
      '-metadata',
      'comment=' + adaptation,
      output('horn-arc.mp4'),
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] }
  )
  function* frames() {
    for (let i = 0; i < count; i++) yield frame(print, i / fps)
  }
  const [[status]] = await Promise.all([once(encoder, 'exit'), pipeline(Readable.from(frames()), encoder.stdin)])
  if (status !== 0) throw new Error('Film encoder exited with ' + status)
}
