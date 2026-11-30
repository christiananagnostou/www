// An offline perspective camera and depth-tested ink splats. The website only decodes the resulting film.
import { arc, seatOrigin } from './arc.mjs'
import { cameraAt, duration } from './camera.mjs'
import { ink, mix, plate, tau, unit } from './ink.mjs'
import { marcher } from './marcher.mjs'
import { addShore, pathX } from './shore.mjs'

export const width = 480,
  height = 300,
  fps = 30
const limit = (x) => Math.max(0, Math.min(1, x))
const stride = 12
export function makeSet() {
  const groups = []
  function place(points, origin = [0, 0, 0], yaw = 0) {
    const packed = new Float32Array(points.length * stride),
      co = Math.cos(yaw),
      si = Math.sin(yaw)
    let lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < points.length; i++) {
      const { x, y, z, radius, color, nx, ny, nz, grain, polished } = points[i]
      const px = origin[0] + x * co + z * si,
        py = origin[1] + y,
        pz = origin[2] + z * co - x * si
      const ax = nx * co + nz * si,
        az = nz * co - nx * si
      const lambert = Math.max(0, -0.48 * ax + 0.73 * ny + 0.49 * az)
      const key = grain * (0.54 + 0.53 * lambert)
      const flex = color === ink.plume ? limit((y - 1.8) / 0.18) : 0
      packed.set(
        [px, py, pz, radius, color[0] * key, color[1] * key, color[2] * key, ax, ny, az, +polished, flex],
        i * stride
      )
      const xyz = [px, py, pz]
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], xyz[k])
        hi[k] = Math.max(hi[k], xyz[k])
      }
    }
    const center = lo.map((v, i) => (v + hi[i]) / 2),
      radius = Math.hypot(...hi.map((v, i) => v - center[i])) + 0.1
    groups.push({ packed, center, radius })
  }
  addShore(place)
  const extras = new Map(),
    shadows = plate(8)
  for (const seat of arc) {
    if (!extras.has(seat.name)) extras.set(seat.name, marcher(seat.name))
    const pos = seatOrigin(seat)
    place(seat.solo ? marcher('mello', true) : extras.get(seat.name), pos, -0.73 * seat.angle)
    for (let i = 0; i < 110; i++) {
      const f = shadows.rand(),
        x = pos[0] + (shadows.rand() - 0.5) * 0.4 + f * 0.39,
        z = pos[2] + (shadows.rand() - 0.5) * 0.28 - f * 0.36
      shadows.dot(x, 0.01, z, 0.028, [71, 75, 65])
    }
  }
  place(shadows.points)
  return groups
}

// Fixed dither belongs to the paper, not to a new random seed each frame.
const paper = new Float32Array(width * height),
  edge = new Float32Array(paper.length),
  screen = new Float32Array(paper.length)
const skyInk = new Float32Array(paper.length)
for (let i = 0; i < paper.length; i++) {
  const x = i % width,
    y = Math.floor(i / width)
  let h = i + 61
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad)
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97)
  paper[i] = ((h ^ (h >>> 15)) >>> 0) / 4294967296 - 0.5
  edge[i] = 1 - 0.11 * ((x - width / 2) / (width / 2)) ** 2 - 0.07 * ((y - height / 2) / (height / 2)) ** 2
  const row = Math.floor((y + x * 0.11) / 2.65)
  const xx = ((x + (row % 2) * 1.35 + y * 0.07) % 2.65) - 1.325,
    yy = ((y + x * 0.11) % 2.65) - 1.325
  screen[i] = Math.hypot(xx, yy) + paper[i] * 0.45
  skyInk[i] = paper[i] + 0.5
}

export function drawFrame(groups, seconds) {
  const { eye, look, lens } = cameraAt(seconds),
    [ex, ey, ez] = eye
  const [fx, fy, fz] = unit(look.map((v, i) => v - eye[i]))
  const [rx, , rz] = unit([-fz, 0, fx]),
    upx = -rz * fy,
    upy = rz * fx - rx * fz,
    upz = rx * fy
  const focal = height / (2 * Math.tan((lens * Math.PI) / 360)),
    pixels = Buffer.allocUnsafe(width * height * 3)
  const depth = new Float32Array(width * height).fill(Infinity)
  const daylight = limit((1 - ez) / 7)
  const phase = (tau * seconds) / duration,
    wind = 0.009 * Math.sin(3 * phase) + 0.004 * Math.sin(5 * phase + 0.7)
  for (let col = 0; col < width; col++) {
    const horizontal = (col + 0.5 - width / 2) / focal,
      dx = fx + rx * horizontal,
      dz = fz + rz * horizontal,
      a = Math.atan2(dx, -dz)
    const ridge =
      0.058 +
      0.025 * Math.sin(3.4 * a + 1) +
      0.012 * Math.sin(12 * a) +
      0.009 * Math.sin(22 * a - 0.8) +
      0.0025 * Math.sin(67 * a) +
      0.0017 * Math.sin(129 * a + 0.8)
    const foothill = ridge * 0.57 + 0.009 * Math.sin(15 * a + 0.5),
      light = 0.5 + 0.5 * Math.cos(a + 0.24)
    for (let row = 0; row < height; row++) {
      const vert = (height / 2 - row - 0.5) / focal,
        dy = fy + upy * vert,
        wx = dx + upx * vert,
        wz = dz + upz * vert
      const elev = dy / Math.hypot(wx, wz),
        idx = row * width + col
      let r, g, b
      if (elev > ridge) {
        const t = limit((elev - ridge) * 2.8),
          sun = 16 * Math.exp(-((a + 0.58) ** 2) / 0.18 - (elev - 0.18) ** 2 / 0.014)
        r = mix(142 + 25 * light, 75 + 8 * light, t) + sun
        g = mix(146 + 16 * light, 88 + 4 * light, t) + 0.8 * sun
        b = mix(139 + 12 * light, 92, t) + 0.6 * sun
      } else if (elev > foothill) {
        const h = limit((elev - foothill) / (ridge - foothill))
        r = 98 + 20 * h
        g = 109 + 20 * h
        b = 104 + 17 * h
      } else if (elev > -0.003) {
        const h = limit(elev / (foothill || 0.01))
        r = 79 + 20 * h
        g = 99 + 19 * h
        b = 94 + 14 * h
      } else {
        const t = -ey / dy,
          x = ex + wx * t,
          z = ez + wz * t
        const water = z < -18.6 + 2.9 * Math.sin(0.19 * x + 0.043 * x) + 0.55 * Math.sin(0.96 * x)
        const mist = limit(t / 155)
        if (water) {
          const ripple = 3.2 * Math.sin(z * 3.6 + Math.sin(x * 0.31)) + 4 * light
          r = 125 + ripple
          g = 143 + ripple
          b = 140 + ripple
        } else {
          const land = 0.5 + 0.5 * Math.sin(x * 0.48 + Math.sin(z * 0.28)) * Math.sin(z * 0.64 + x * 0.13)
          const path = limit((1.37 - Math.abs(x - pathX(z))) * 2.0)
          r = 86 + 13 * land + 26 * path
          g = 92 + 12 * land + 16 * path
          b = 76 + 9 * land + 15 * path
        }
        r = mix(r, 138, mist)
        g = mix(g, 148, mist)
        b = mix(b, 132, mist)
      }
      const noise = paper[idx] * 5,
        offset = idx * 3
      pixels[offset] = r + noise
      pixels[offset + 1] = g + noise
      pixels[offset + 2] = b + noise
    }
  }
  for (const { packed, center, radius: bound } of groups) {
    const gx = center[0] - ex,
      gy = center[1] - ey,
      gz = center[2] - ez,
      gDepth = gx * fx + gy * fy + gz * fz
    if (
      gDepth + bound < 0.05 ||
      Math.abs(gx * rx + gz * rz) > ((gDepth + bound) * width) / (2 * focal) + bound ||
      Math.abs(gx * upx + gy * upy + gz * upz) > ((gDepth + bound) * height) / (2 * focal) + bound
    )
      continue
    for (let i = 0; i < packed.length; i += stride) {
      const flutter = wind * packed[i + 11]
      const dx = packed[i] + flutter - ex,
        dy = packed[i + 1] + flutter * 0.4 - ey,
        dz = packed[i + 2] + flutter * 0.24 - ez,
        z = dx * fx + dy * fy + dz * fz
      if (z < 0.052) continue
      const scale = focal / z,
        x = width / 2 + (dx * rx + dz * rz) * scale,
        y = height / 2 - (dx * upx + dy * upy + dz * upz) * scale
      const size = Math.min(9.5, Math.max(0.65, packed[i + 3] * scale * 0.94))
      if (x < -size || y < -size || x >= width + size || y >= height + size) continue
      let pigment = 1
      if (packed[i + 10]) {
        const inv = 1 / Math.hypot(dx, dy, dz),
          n = -(packed[i + 7] * dx + packed[i + 8] * dy + packed[i + 9] * dz) * inv
        const reflectedY = 2 * n * packed[i + 8] + dy * inv
        pigment = 0.66 + 0.64 * limit(reflectedY * 3.5 + 0.45) + 0.66 * Math.exp(-((reflectedY + 0.1) ** 2) / 0.015)
      }
      const fog = Math.min(0.39, z * 0.005)
      const r = mix(packed[i + 4] * pigment, 142, fog),
        g = mix(packed[i + 5] * pigment, 150, fog),
        b = mix(packed[i + 6] * pigment, 136, fog)
      const x0 = Math.max(0, Math.floor(x - size)),
        x1 = Math.min(width - 1, Math.ceil(x + size))
      const y0 = Math.max(0, Math.floor(y - size)),
        y1 = Math.min(height - 1, Math.ceil(y + size)),
        rr = size * size
      for (let py = y0; py <= y1; py++)
        for (let px = x0; px <= x1; px++) {
          const id = py * width + px,
            dd = (py + 0.5 - y) ** 2 + (px + 0.5 - x) ** 2
          if (dd > rr || depth[id] < z) continue
          depth[id] = z
          const offset = id * 3,
            w = limit((size - Math.sqrt(dd)) * 1.35 + 0.35),
            shade = 1 - (0.035 * dd) / rr
          pixels[offset] = mix(pixels[offset], r * shade, w)
          pixels[offset + 1] = mix(pixels[offset + 1], g * shade, w)
          pixels[offset + 2] = mix(pixels[offset + 2], b * shade, w)
        }
    }
  }
  // Pull focus with the lens. Out-of-focus desks and grass lose detail, not the quill or valve block.
  const focus = Math.hypot(...look.map((v, i) => v - eye[i])),
    aperture = limit((3 - focus) / 2.4)
  const blur = aperture > 0 ? new Float32Array(paper.length) : null
  if (aperture > 0) {
    const size = 4,
      sw = width / size,
      sh = height / size,
      soft = new Float32Array(sw * sh * 3)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const a = (y * width + x) * 3,
          b = ((y >> 2) * sw + (x >> 2)) * 3
        for (let k = 0; k < 3; k++) soft[b + k] += pixels[a + k] / 16
      }
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const id = y * width + x,
          amount = aperture * limit((depth[id] - focus - 0.2) * 0.88)
        if (!amount) continue
        const sx = Math.max(0, Math.min(sw - 1.001, (x - 1.5) / 4)),
          sy = Math.max(0, Math.min(sh - 1.001, (y - 1.5) / 4))
        const ix = Math.floor(sx),
          iy = Math.floor(sy),
          offset = (iy * sw + ix) * 3
        for (let k = 0; k < 3; k++) {
          const b = offset + k
          const value = mix(
            mix(soft[b], soft[b + 3], sx - ix),
            mix(soft[b + sw * 3], soft[b + sw * 3 + 3], sx - ix),
            sy - iy
          )
          pixels[3 * id + k] = mix(pixels[3 * id + k], value, amount)
        }
        blur[id] = amount * 0.84
      }
  }
  for (let i = 0; i < paper.length; i++) {
    const k = 3 * i,
      r = pixels[k],
      g = pixels[k + 1],
      b = pixels[k + 2],
      lum = 0.25 * r + 0.55 * g + 0.2 * b
    const tone = limit((lum - 14) / 194),
      z = depth[i],
      back = z === Infinity
    // A charcoal underprint with reserved edges and irregular silver points. Leave air between marks
    // on the horizon; the highest density and brightest ink belong to the feather and the bell.
    const haze = tone * tone,
      atmosphere =
        36 + 112 * haze + daylight * (10 + 25 * tone) + limit((skyInk[i] - (0.98 - 0.32 * haze)) * 6) * (13 + 32 * haze)
    let light = atmosphere
    if (!back) {
      const near = Math.min(depth[i + 1] ?? z, depth[i + width] ?? z),
        far = Math.max(depth[i + 1] ?? z, depth[i + width] ?? z)
      const silhouette = far > z + 0.04 * z && near >= z - 0.016 * z
      const stipple = limit((Math.sqrt(tone) * 1.58 - screen[i]) * 1.78 + 0.35)
      const structure = silhouette ? Math.min(20, 8 + tone * 19) : 0
      light = mix(21 + 72 * tone + stipple * (17 + 128 * tone) + structure + daylight * 7, atmosphere, blur?.[i] ?? 0)
    }
    light = (light + paper[i] * 2.2) * edge[i]
    pixels[k] = Math.min(255, light + 3 + tone * 8 + (r - lum) * 0.49)
    pixels[k + 1] = Math.min(255, light + 3 + tone * 4 + (g - lum) * 0.43)
    pixels[k + 2] = Math.min(255, light + 3 - tone * 2 + (b - lum) * 0.37)
  }
  return pixels
}
