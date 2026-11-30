import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { expect, it } from 'vitest'

it.each(['horn-arc', 'aussie'])('keeps %s a credited silver print with a small, visible red accent', async (name) => {
  const image = sharp(fileURLToPath(new URL('../../public/postcards/' + name + '.webp', import.meta.url)))
  const metadata = await image.metadata()
  expect(metadata.exif.toString('latin1')).toContain('halfthinkery')
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true })
  let red = 0,
    other = 0
  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2]
    if (Math.max(r, g, b) - Math.min(r, g, b) <= 12) continue
    if (r > g + 10 && r > b + 8) red++
    else other++
  }
  const area = info.width * info.height
  expect(red / area).toBeGreaterThan(0.0005)
  expect(red / area).toBeLessThan(0.02)
  expect(other / area).toBeLessThan(0.0005)
})
