import sharp from 'sharp'

import { cameraAt, width, height } from './camera.mjs'

// Pinned to this source: geometry below follows the photographed sleeve and feather, not invented figures.
export const source = {
  title: 'SCV 2009',
  author: 'halfthinkery',
  page: 'https://www.flickr.com/photos/halfthinkery/3630639173',
  license: 'https://creativecommons.org/licenses/by/2.0/',
  original: 'https://live.staticflickr.com/3349/3630639173_84b768d1c7_o.jpg',
  sha256: '71f5a5ddcd69d4b51b332086827d64d3974ad33243a848b5e0be8587c78d76ab',
}
const clamp = (x) => Math.max(0, Math.min(1, x))

// One photographic print. Encode light and a single red separation, rather than tinting every neutral.
export async function prepare(original) {
  const { data, info } = await sharp(original)
    .resize({ width: 2560 })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })
  const scale = info.width / 1024,
    size = info.width * info.height
  const silver = Buffer.alloc(size),
    red = Buffer.alloc(size),
    feather = Buffer.alloc(size)
  for (let i = 0; i < size; i++) {
    const r = data[i * 3],
      g = data[i * 3 + 1],
      b = data[i * 3 + 2],
      x = (i % info.width) / scale,
      y = Math.floor(i / info.width) / scale
    const luma = (0.3 * r + 0.43 * g + 0.27 * b) / 255
    silver[i] = Math.round(13 + 218 * (luma * luma * (3 - 2 * luma) * 0.4 + luma * 0.6))
    // The nearer performer's sleeve alone: hue keys the fabric edge. Gloves, skin, horn and grass stay neutral.
    if (x > 659 && x < 692 && y > 310 && y < 337) {
      const window = clamp((x - 659) / 2) * clamp((692 - x) / 5) * clamp((y - 310) / 3) * clamp((337 - y) / 3)
      const dye = clamp((r - 1.65 * g - 16) / 110) * clamp((r - 1.65 * b - 16) / 110)
      red[i] = Math.round(52 * window * dye)
    }
    // A wind field around the real quill, zero at the brim. The instrument, grip and face are never warped.
    if (x > 639 && x < 719 && y > 226 && y < 286) {
      const flex = clamp((282 - y) / 41)
      const quill = 693 - 0.38 * (282 - y)
      feather[i] = Math.round(255 * flex * clamp((y - 226) / 16) * Math.exp(-((x - quill) ** 2) / 245))
    }
  }
  // Lower the grain of the grass and distant ranks before moving the print. Preserve fine metal and quill edges.
  const soft = await sharp(silver, { raw: { width: info.width, height: info.height, channels: 1 } })
    .blur(2.6)
    .greyscale()
    .raw()
    .toBuffer()
  for (let i = 0; i < size; i++) {
    const x = (i % info.width) / scale,
      y = Math.floor(i / info.width) / scale
    const focus = Math.exp(-(((x - 686) / 142) ** 2 + ((y - 295) / 124) ** 2))
    const grass = clamp((Math.min(data[i * 3], data[i * 3 + 1]) - data[i * 3 + 2] - 16) / 37)
    silver[i] = Math.round(mix(soft[i], silver[i], 0.15 + 0.85 * focus * (1 - grass * 0.9)))
  }
  return { silver, red, feather, stride: info.width, scale }
}

const mix = (a, b, t) => a + (b - a) * t
function sample(channel, i, stride, fx, fy) {
  return mix(mix(channel[i], channel[i + 1], fx), mix(channel[i + stride], channel[i + stride + 1], fx), fy)
}

// Sample at fractional photo coordinates. Integer crop steps are particularly visible on slow moves.
export function frame(print, seconds) {
  const { x, y, span, wind } = cameraAt(seconds),
    { silver, red, feather, stride, scale } = print
  const step = (span * scale) / width,
    left = x * scale - ((width - 1) * step) / 2,
    top = y * scale - ((height - 1) * step) / 2
  const pixels = Buffer.allocUnsafe(width * height * 3)
  for (let row = 0, offset = 0; row < height; row++) {
    const sy = top + row * step,
      iy = Math.floor(sy),
      fy = sy - iy,
      base = iy * stride
    for (let col = 0; col < width; col++, offset += 3) {
      let sx = left + col * step,
        ix = Math.floor(sx),
        fx = sx - ix
      const flex = sample(feather, base + ix, stride, fx, fy)
      if (flex) {
        sx -= (wind * 1.65 * scale * flex) / 255
        ix = Math.floor(sx)
        fx = sx - ix
      }
      const i = base + ix
      const light = sample(silver, i, stride, fx, fy),
        dye = sample(red, i, stride, fx, fy)
      pixels[offset] = Math.round(light + 0.7 * dye)
      pixels[offset + 1] = Math.round(light - 0.28 * dye)
      pixels[offset + 2] = Math.round(light - 0.24 * dye)
    }
  }
  return pixels
}
