import type { Gesture } from './ensemble'

type Field = Gesture & { time: number; energy: number; melody: number }

const levels = 48
const stamp = 20
const { abs, cos, sin, hypot, min } = Math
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

// Interleaved standing waves. The closer to center, the closer the two tunings lock.
function resonance(x: number, y: number, field: Field) {
  const { time, pressure, hover } = field
  const radius = hypot(x, y)
  if (radius > 1) {
    const wave = cos((radius - 1) * 17 - time * 1.8)
    return (0.26 + pressure * 0.28) * (1 + wave) * peak(1.2 * (radius - 1.5)) * min(1, (radius - 1) * 6)
  }
  const angle = Math.atan2(y, x) + time * 0.105
  const drift = 0.24 * sin(time * 0.52) * (1 - hover) + (field.x - 0.5) * 2.6 * hover
  const phase = 3 * angle + drift * sin(2 * angle)
  const pitch = (0.5 - field.y) * hover + field.melody * 0.21
  const body = radius - 0.49 - 0.036 * sin(time * 0.9) - pressure * 0.04 - field.energy * 0.04
  const weave = 0.43 * sin(radius * 5 + time * 0.64) + pitch
  const a = body - 0.355 * cos(phase + weave)
  const b = body + 0.355 * cos(phase - weave)
  const outer = radius - 0.82 - 0.085 * cos(phase * 2)
  const strands = peak(18 * a) + peak(18 * b) + 0.48 * peak(29 * outer)
  const seam = peak(23 * (body - 0.16 * cos(2 * phase - time * 0.35)))
  return (0.73 + pressure * 0.25 + field.energy * 0.3) * strands + 0.28 * seam + 0.1 * peak(5 * body)
}

export function renderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const scale = min(2, Math.ceil(window.devicePixelRatio))
  const atlas = makeAtlas(scale)
  const stampSize = stamp * scale
  const w = (canvas.width = Math.round(canvas.clientWidth * scale))
  const h = (canvas.height = Math.round(canvas.clientHeight * scale))
  const unit = min(w, h) / 2
  const width = w / unit
  const height = h / unit
  const step = scale * 4
  ctx.globalCompositeOperation = 'lighter'

  function draw(field: Field) {
    ctx.clearRect(0, 0, w, h)
    for (let i = Math.floor(w / 2) % step; i < w; i += step) {
      const x = (2 * i) / w - 1
      for (let j = Math.floor(h / 2) % step; j < h; j += step) {
        const y = (2 * j) / h - 1
        const level = resonance((x * width) / 2, (y * height) / 2, field)
        const touch = field.hover > 0.01 ? peak(18 * hypot(i / unit - field.x * width, j / unit - field.y * height)) : 0
        const edge = min(1, (1 - abs(y)) * 8, (1 - abs(x)) * 8)
        const brightness = min(1, (level + field.hover * touch) * edge)
        const index = Math.round(brightness * (levels - 1))
        ctx.drawImage(
          atlas,
          index * stampSize,
          0,
          stampSize,
          stampSize,
          i - stampSize / 2,
          j - stampSize / 2,
          stampSize,
          stampSize
        )
      }
    }
  }
  return draw
}
