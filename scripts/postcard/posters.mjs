import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

// Make the no-JS and reduced-motion prints with the same pen as the live canvas.
const file = (path) => fileURLToPath(new URL(path, import.meta.url))
const source = stripTypeScriptTypes(await readFile(file('../../components/Home/vanguard/engraving.ts'), 'utf8'))
const cues = JSON.parse(await readFile(file('../../lib/home/vanguardCues.json'), 'utf8'))
const data = Buffer.from(cues.data, 'base64')
const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {})
try {
  const page = await browser.newPage()
  for (const [name, w, h, t] of [
    ['arc', 384, 400, 0],
    ['arc-wide', 720, 280, 0],
    ['plume', 384, 400, 46],
    ['plume-wide', 720, 280, 46],
  ]) {
    const i = Math.round(t * cues.hz) * 3
    const png = await page.evaluate(
      async ({ source: code, w: width, h: height, cue, duration }) => {
        const { createEngraving } = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
        const canvas = document.createElement('canvas'),
          plate = createEngraving(canvas)
        plate.size(width, height, 1)
        plate.draw(cue, duration)
        return canvas.toDataURL().split(',')[1]
      },
      {
        source,
        w,
        h,
        cue: { t, energy: data[i] / 255, pitch: data[i + 1] / 255, attack: data[i + 2] / 255 },
        duration: cues.duration,
      }
    )
    await sharp(Buffer.from(png, 'base64'))
      .webp({ quality: 85 })
      .toFile(file('../../public/postcards/' + name + '.webp'))
  }
} finally {
  await browser.close()
}
