import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

import { duration, phraseAt } from '../../components/Home/vanguard/score.ts'

// Make the no-JS and reduced-motion prints with the same pen as the live canvas.
const file = (path) => fileURLToPath(new URL(path, import.meta.url))
const source = stripTypeScriptTypes(await readFile(file('../../components/Home/vanguard/engraving.ts'), 'utf8'))
const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {})
try {
  const page = await browser.newPage()
  for (const [name, w, h, t] of [
    ['arc', 384, 400, 0],
    ['arc-wide', 720, 280, 0],
    ['plume', 384, 400, 46],
    ['plume-wide', 720, 280, 46],
  ]) {
    const png = await page.evaluate(
      async ({ source: code, w: width, h: height, cue, seconds }) => {
        const { createEngraving } = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
        const canvas = document.createElement('canvas'),
          plate = createEngraving(canvas)
        plate.size(width, height, 1)
        plate.draw(cue, seconds)
        return canvas.toDataURL().split(',')[1]
      },
      { source, w, h, cue: phraseAt(t), seconds: duration }
    )
    await sharp(Buffer.from(png, 'base64'))
      .webp({ quality: 78, effort: 6 })
      .toFile(file('../../public/postcards/' + name + '.webp'))
  }
} finally {
  await browser.close()
}
