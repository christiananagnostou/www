import type { Gesture } from './ensemble'

type Field = Gesture & {
  time: number
  energy: number
  melody: number
  low: number
  high: number
  body: number
  rim: number
}

type Point = { x: number; y: number; radius: number; angle: number; edge: number }

const levels = 48
const stamp = 20
const { abs, cos, sin, min } = Math
const peak = (distance: number) => 1 / (1 + distance * distance)

// Bake the glyphs and their light spill once instead of blurring the entire canvas every frame.
function makeAtlas(scale: number) {
  const atlas = document.createElement('canvas')
  atlas.width = stamp * scale * levels
  atlas.height = stamp * scale
  const ink = atlas.getContext('2d')!
  ink.scale(scale, scale)
  ink.font = '6px monospace'
  ink.textAlign = 'center'
  ink.textBaseline = 'middle'
  for (let i = 0; i < levels; i++) {
    const level = i / (levels - 1)
    const x = stamp * (i + 0.5)
    const y = stamp / 2
    const halo = ink.createRadialGradient(x, y, 0, x, y, y)
    halo.addColorStop(0, 'rgba(255,237,211,0.28)')
    halo.addColorStop(0.45, 'rgba(255,219,171,0.077)')
    halo.addColorStop(1, 'rgba(255,215,165,0)')
    ink.globalAlpha = level ** 2.6
    ink.fillStyle = halo
    ink.fillRect(x - y, 0, stamp, stamp)
    ink.fillStyle = 'rgb(239,242,248)'
    ink.globalAlpha = min(1, 0.1 + level * 1.23)
    ink.fillText('··::+×+*#'[Math.floor(level * 8)], x, y + 0.35)
  }
  return atlas
}

// Color the spill between glyphs. The brightest strokes stay close to white brass.
function lighting(atlas: HTMLCanvasElement) {
  const tinted = atlas.cloneNode() as HTMLCanvasElement
  const ink = tinted.getContext('2d')!
  const gold = [255, 116, 64]
  const berry = [193, 67, 148]
  let last = ''
  return ({ y, hover }: Field) => {
    const strength = Math.round((80 + 16 * y) * hover * min(1, Math.max(0.75, 2.5 * abs(y - 0.5))))
    if (!strength) return atlas
    const color = gold.map((channel, i) => Math.round(channel + (berry[i] - channel) * y)).join(',')
    const key = color + ':' + strength
    if (last === key) return tinted
    last = key
    ink.globalCompositeOperation = 'copy'
    ink.globalAlpha = 1
    ink.drawImage(atlas, 0, 0)
    const wash = ink.createLinearGradient(0, 0, atlas.width, 0)
    wash.addColorStop(0, `rgba(${color},0.28)`)
    wash.addColorStop(0.32, `rgb(${color})`)
    wash.addColorStop(0.63, `rgb(${color})`)
    wash.addColorStop(1, `rgba(${color},0.29)`)
    ink.globalAlpha = strength / 100
    ink.globalCompositeOperation = 'source-atop'
    ink.fillStyle = wash
    ink.fillRect(0, 0, atlas.width, atlas.height)
    return tinted
  }
}

// Interleaved standing waves. Compute the shape once per frame, not per glyph.
function resonance(field: Field) {
  const { time, pressure, hover, energy, low, high, body, rim } = field
  const reach = (field.x * 2 - 1) * hover
  const lift = (0.5 - field.y) * hover
  const drift = 0.24 * sin(time * 0.52) * (1 - hover) + reach * (0.9 + 0.4 * reach)
  const pitch = lift + field.melody * 0.5
  const sharpness = 18 + 3 * reach
  const recoil = abs(reach) * (body * 0.012 - rim * 0.006)
  const center = 0.49 + 0.036 * sin(time * 0.9) + pressure * 0.028 + energy * 0.055 + recoil
  const span = 0.355 + low * 0.04 - high * 0.025
  const light = 0.73 + pressure * 0.14 + energy * 0.42 + lift * 0.21
  const ringLight = 0.65 * (0.26 + pressure * 0.28 + rim * 0.1)

  return ({ radius, angle }: Point) => {
    if (radius > 1) {
      // Narrow the crest without changing the spacing or speed of the ripples.
      const wave = 1 + cos((radius - 1) * 17 - time * 1.8)
      const crest = (wave * wave) / 2
      return ringLight * crest * peak(1.2 * (radius - 1.5)) * min(1, (radius - 1) * 6)
    }
    angle += time * 0.105
    const phase = 3 * angle + drift * sin(2 * angle)
    const offset = radius - center
    const weave = 0.43 * sin(radius * 5 + time * 0.64) + pitch
    const a = offset - span * cos(phase + weave)
    const b = offset + span * cos(phase - weave)
    const outer = radius - 0.82 - (0.085 + high * 0.048) * cos(phase * 2)
    const strands = peak(sharpness * a) + peak(sharpness * b)
    const seam = peak(23 * (offset - 0.16 * cos(2 * phase - time * 0.35)))
    const pulse = body * (1 - radius) + rim * radius
    return (
      (light + pulse * 0.32) * strands +
      (0.48 * light + high * 0.18 + rim * 0.25) * peak(29 * outer) +
      (0.28 + body * 0.25) * seam +
      0.1 * peak(5 * offset)
    )
  }
}

export function renderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const scale = min(2, Math.ceil(window.devicePixelRatio))
  const illuminate = lighting(makeAtlas(scale))
  const size = stamp * scale
  const w = (canvas.width = Math.round(canvas.clientWidth * scale))
  const h = (canvas.height = Math.round(canvas.clientHeight * scale))
  // Leave room for the rings beside Projects. The wide mobile strip is still height-limited.
  const diameter = min(w * 0.7, h)
  const step = scale * 4
  const grid: Point[] = []
  ctx.globalCompositeOperation = 'lighter'

  // Positions, angles and the edge fade only change on resize.
  for (let x = Math.floor(w / 2) % step; x < w; x += step) {
    const u = (2 * x) / w - 1
    const dx = u * (w / diameter)
    for (let y = Math.floor(h / 2) % step; y < h; y += step) {
      const v = (2 * y) / h - 1
      const dy = v * (h / diameter)
      const radius = Math.hypot(dx, dy)
      const angle = Math.atan2(dy, dx)
      const edge = min(1, (1 - abs(u)) * 8, (1 - abs(v)) * 8)
      grid.push({ x, y, radius, angle, edge })
    }
  }

  return (field: Field) => {
    const sample = resonance(field)
    const atlas = illuminate(field)
    const focus = ((36 - field.pressure * 18) / min(w, h)) ** 2
    const pointerX = field.x * w
    const pointerY = field.y * h
    ctx.clearRect(0, 0, w, h)
    for (const point of grid) {
      const { x, y, edge } = point
      let light = sample(point)
      if (field.hover > 0.01) {
        const distanceSquared = (x - pointerX) ** 2 + (y - pointerY) ** 2
        light += field.hover / (1 + focus * distanceSquared)
      }
      const index = Math.round(min(1, light * edge) * (levels - 1))
      ctx.drawImage(atlas, index * size, 0, size, size, x - size / 2, y - size / 2, size, size)
    }
  }
}
