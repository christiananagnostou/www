// Offline printmaking primitives. Every mark has a position, surface normal, pigment and physical size.
export const tau = 2 * Math.PI
export const unit = ([x, y, z]) => {
  const n = Math.hypot(x, y, z) || 1
  return [x / n, y / n, z / n]
}
export const mix = (a, b, t) => a + (b - a) * t
function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function plate(seed = 1, detail = 1) {
  const rand = random(seed)
  const points = []
  function dot(x, y, z, radius, color, normal = [0, 0.8, 0.6], polished = false) {
    const [nx, ny, nz] = normal
    points.push({ x, y, z, radius, color, nx, ny, nz, grain: 0.96 + rand() * 0.075, polished })
  }
  function skin(nu, nv, radius, color, sample, polished = false) {
    const uCount = Math.max(5, Math.ceil(nu * detail)),
      vCount = Math.max(2, Math.ceil(nv * detail))
    for (let j = 0; j < vCount; j++) {
      for (let i = 0; i < uCount; i++) {
        const u = (i + 0.1 + rand() * 0.8) / uCount,
          v = (j + 0.1 + rand() * 0.8) / vCount
        const [x, y, z, nx, ny, nz, ink] = sample(u, v)
        dot(x, y, z, radius / detail, ink ?? color, unit([nx, ny, nz]), polished)
      }
    }
  }
  function oval(c, radii, color, density = 1) {
    const [a, b, d] = radii
    const n = Math.max(a, b, d) * density
    skin(Math.max(12, 155 * n), Math.max(8, 92 * n), 0.019 / density, color, (u, v) => {
      const phi = u * tau,
        sy = v * 2 - 1,
        ring = Math.sqrt(1 - sy * sy)
      const sx = Math.cos(phi) * ring,
        sz = Math.sin(phi) * ring
      return [c[0] + a * sx, c[1] + b * sy, c[2] + d * sz, sx / a, sy / b, sz / d]
    })
  }
  function sleeve(a, b, r0, r1, color) {
    const [dx, dy, dz] = unit(b.map((v, i) => v - a[i])),
      [sx, sy, sz] = unit([-dz, 0, dx])
    const bx = dy * sz - dz * sy,
      by = dz * sx - dx * sz,
      bz = dx * sy - dy * sx
    skin(40, 32, 0.01, color, (u, v) => {
      const co = Math.cos(u * tau),
        si = Math.sin(u * tau),
        r = mix(r0, r1, v) * (1 + 0.045 * Math.sin(8 * u * tau + 2 * v))
      const nx = sx * co + bx * si,
        ny = sy * co + by * si,
        nz = sz * co + bz * si
      return [mix(a[0], b[0], v) + r * nx, mix(a[1], b[1], v) + r * ny, mix(a[2], b[2], v) + r * nz, nx, ny, nz]
    })
  }
  // Sample a tube by arc length, so bends carry the same ink density as straight runs.
  function tube(path, radius, color, polished = false, step = Math.min(0.032, Math.max(0.0035, radius * 0.82))) {
    const around = Math.max(4, Math.min(24, Math.ceil(((tau * radius) / step) * detail)))
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j],
        diff = b.map((v, i) => v - a[i])
      const length = Math.hypot(...diff)
      if (length < 0.00001) continue
      const [dx, dy, dz] = unit(diff)
      const [sx, sy, sz] = Math.abs(dy) < 0.85 ? unit([-dz, 0, dx]) : unit([0, dz, -dy])
      const bx = dy * sz - dz * sy,
        by = dz * sx - dx * sz,
        bz = dx * sy - dy * sx
      const along = Math.max(1, Math.ceil((length / step) * detail))
      for (let l = 0; l < along; l++)
        for (let k = 0; k < around; k++) {
          const t = (l + rand()) / along,
            angle = (tau * (k + rand() * 0.8)) / around,
            co = Math.cos(angle),
            si = Math.sin(angle)
          const nx = sx * co + bx * si,
            ny = sy * co + by * si,
            nz = sz * co + bz * si
          dot(
            a[0] + diff[0] * t + radius * nx,
            a[1] + diff[1] * t + radius * ny,
            a[2] + diff[2] * t + radius * nz,
            (Math.max(step, (radius * tau) / around) * 0.89) / detail,
            color,
            [nx, ny, nz],
            polished
          )
        }
    }
  }
  return { points, rand, dot, skin, oval, sleeve, tube }
}

export const curve = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n))
export const ink = {
  felt: [67, 86, 75],
  band: [48, 54, 49],
  rim: [120, 133, 119],
  coat: [153, 74, 65],
  cream: [214, 210, 191],
  plume: [239, 236, 218],
  pants: [54, 58, 55],
  boot: [46, 48, 45],
  face: [151, 116, 92],
  shade: [94, 72, 60],
  metal: [184, 194, 187],
  gold: [210, 177, 124],
  darkMetal: [113, 123, 121],
  wheel: [60, 65, 60],
  grass: [125, 137, 104],
}
