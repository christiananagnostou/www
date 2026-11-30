import { curve, ink as c, mix, plate, tau } from './ink.mjs'

// The 2009 and 2011 field photographs show a low, asymmetrically pinned brim and a feather curling over it.
function brim(a, r) {
  const x = Math.cos(a) * r,
    z = Math.sin(a) * r
  const pin = Math.max(0, x) ** 2.8
  return [0.217 * x * (1 - 0.22 * pin), 1.756 - 0.067 * z + 0.075 * pin - 0.01 * r, 0.219 * z]
}
const spine = (t) => [
  0.136 + 0.021 * Math.sin(t * Math.PI),
  1.799 + 0.21 * Math.sin(t * Math.PI * 0.81),
  -0.023 - 0.264 * t,
]

function aussie(p, close) {
  p.skin(104, 21, 0.0068, c.felt, (u, v) => {
    const a = u * tau,
      r = mix(0.46, 1, v),
      [x, y, z] = brim(a, r)
    return [x, y, z, -0.8 * Math.max(0, Math.cos(a)) ** 2 * r, 1, 0.28]
  })
  p.tube(
    curve(85, (t) => brim(t * tau, 1)),
    0.0032,
    c.rim,
    false,
    0.0041
  )
  p.skin(74, 19, 0.0068, c.felt, (u, v) => {
    const a = u * tau,
      dx = Math.cos(a),
      dz = Math.sin(a),
      r = 1 - 0.23 * v
    return [
      0.109 * dx * r,
      1.757 + 0.092 * v - 0.024 * dz - 0.013 * Math.abs(dz) * v,
      0.143 * dz * r,
      dx,
      0.29,
      dz,
      v < 0.26 ? c.band : c.felt,
    ]
  })
  p.oval([0, 1.838, -0.003], [0.087, 0.017, 0.111], c.felt, 2)
  p.oval([0.139, 1.795, -0.013], [0.012, 0.02, 0.022], c.gold, 4)
  // A curved quill with many tapered vane filaments, rather than a plume-shaped cone.
  p.tube(curve(23, spine), 0.005, c.cream, false, 0.005)
  const strands = close ? 510 : 85
  for (let i = 0; i < strands; i++) {
    const t = (i + p.rand()) / strands,
      q = spine(t),
      a = p.rand() * tau
    const spread = 0.012 + 0.071 * Math.sin(t * Math.PI) ** 0.65,
      length = spread * (0.75 + 0.4 * p.rand())
    const steps = close ? 19 : 7
    for (let j = 0; j < steps; j++) {
      const f = j / steps
      p.dot(
        q[0] + length * f * Math.cos(a),
        q[1] + length * f * Math.sin(a) + 0.034 * f - 0.044 * f * f,
        q[2] - 0.075 * f,
        (close ? 0.0048 : 0.009) * (1.1 - 0.62 * f),
        c.plume,
        [0.35 * Math.cos(a), 0.9, Math.sin(a) * 0.43]
      )
    }
  }
}

function head(p, solo) {
  // Jaw, cheekbone and brow of an anonymous player; the eyes stay in the shadow of the brim.
  const outline = [
    [1.519, 0.039, 0.06, 0.018],
    [1.548, 0.064, 0.074, 0.012],
    [1.584, 0.077, 0.084, 0.006],
    [1.632, 0.086, 0.093, 0],
    [1.675, 0.09, 0.102, -0.002],
    [1.713, 0.085, 0.102, -0.004],
    [1.769, 0.076, 0.09, -0.003],
  ]
  p.skin(100, 66, 0.0048, c.face, (u, v) => {
    const y = mix(outline[0][0], outline.at(-1)[0], v),
      i = Math.max(
        0,
        outline.findLastIndex(([h]) => h <= y)
      )
    const a = outline[i],
      b = outline[Math.min(i + 1, outline.length - 1)],
      t = (y - a[0]) / (b[0] - a[0] || 1)
    const nx = Math.cos(u * tau),
      nz = Math.sin(u * tau),
      rx = mix(a[1], b[1], t),
      rz = mix(a[2], b[2], t)
    const cheek = 0.01 * Math.exp(-((y - 1.642) ** 2) / 0.0005) * Math.abs(nx) * Math.max(0, nz)
    const shade = nz < 0.02 && y > 1.661 - 0.027 * Math.max(0, -nz) ? c.band : y > 1.665 && nz > 0.12 ? c.shade : c.face
    return [rx * nx + cheek * nx, y, rz * nz + mix(a[3], b[3], t) + cheek * 0.6, nx, (y - 1.65) * 3.3, nz, shade]
  })
  p.tube(
    [
      [0, 1.68, 0.082],
      [0, 1.65, 0.094],
      [0, 1.63, 0.108],
    ],
    0.012,
    c.face,
    false,
    0.004
  )
  p.oval([0, 1.631, 0.104], [0.018, 0.012, 0.014], c.face, 3)
  p.tube(
    [
      [-0.021, 1.602, 0.091],
      [0, 1.602, 0.097],
      [0.023, 1.6, 0.088],
    ],
    0.0035,
    c.shade,
    false,
    0.003
  )
  if (solo)
    for (const s of [-1, 1]) {
      p.tube(
        [
          [0.015 * s, 1.666, 0.096],
          [0.036 * s, 1.668, 0.091],
          [0.055 * s, 1.664, 0.078],
        ],
        0.0038,
        c.band,
        false,
        0.003
      )
      p.tube(
        [
          [0.031 * s, 1.672, 0.096],
          [0.052 * s, 1.672, 0.083],
        ],
        0.0024,
        c.shade,
        false,
        0.003
      )
    }
}

function horn(p, name, solo) {
  const contra = name === 'contra',
    radius = { trumpet: 0.061, mello: 0.137, contra: 0.235, euph: 0.151, bari: 0.116 }[name]
  const length = contra ? 0.58 : name === 'trumpet' ? 0.44 : 0.49
  const point = (x, y, z) => [x - (contra ? 0.134 : 0), 1.602 + y + (contra ? 0.185 : 0) + 0.17 * z, 0.099 + z]
  const pipe = (path, r = 0.009) =>
    p.tube(
      path.map((v) => point(...v)),
      r,
      c.metal,
      true
    )
  // A straight leadpipe and mouthpiece, three pistons, and nested return crooks under the bell throat.
  pipe(
    [
      [0, 0, 0],
      [0, 0, 0.1],
      [0.026, 0.002, 0.23],
      [0.048, -0.015, 0.31],
    ],
    0.0075
  )
  pipe(
    [
      [0, 0, 0],
      [0, 0, 0.02],
    ],
    0.015
  )
  const wrap = (x, z0, z1, y, drop, r) => {
    const zMid = (z0 + z1) / 2,
      half = (z1 - z0) / 2,
      bend = Math.min(drop / 2, half)
    const path = [
      [x, y, z0 + bend],
      [x, y, z1 - bend],
      ...curve(11, (t) => [x, y - bend + bend * Math.cos(t * Math.PI), z1 - bend + bend * Math.sin(t * Math.PI)]),
      [x, y - drop, zMid],
      [x, y - drop, z0 + bend],
      ...curve(11, (t) => [x, y - bend - bend * Math.cos(t * Math.PI), z0 + bend - bend * Math.sin(t * Math.PI)]),
    ]
    pipe(path, r)
  }
  const size = contra ? 1.5 : 1
  wrap(-0.025, 0.055, 0.334, -0.004, 0.149 * size, 0.011 * size)
  wrap(0.027, 0.102, 0.369, -0.054, 0.081 * size, 0.008)
  wrap(0.055, 0.132, 0.281, -0.087, 0.04, 0.0065)
  for (let i = 0; i < 3; i++) {
    const z = 0.163 + 0.031 * i
    pipe(
      [
        [0.009, -0.109, z],
        [0.009, 0.02, z],
      ],
      0.012
    )
    pipe(
      [
        [0.009, 0.02, z],
        [0.009, 0.04, z],
      ],
      0.0045
    )
    pipe(
      [
        [0.009, 0.039, z],
        [0.009, 0.044, z],
      ],
      0.0115
    )
  }
  const flare = (t) => 0.012 + (radius - 0.012) * (0.09 * t + 0.91 * t ** 3.9)
  p.skin(
    120,
    61,
    0.005,
    c.metal,
    (u, v) => {
      const a = u * tau,
        co = Math.cos(a),
        si = Math.sin(a),
        r = flare(v)
      const z = 0.084 + (length - 0.084) * v
      const [x, y, d] = point(-0.034 + co * r, 0.045 + si * r, z)
      return [x, y, d, co, si, -0.11 - 1.35 * v ** 3, c.metal]
    },
    true
  )
  p.tube(
    curve(90, (t) => point(-0.034 + radius * Math.cos(t * tau), 0.045 + radius * Math.sin(t * tau), length)),
    0.0034,
    solo ? c.gold : c.metal,
    true,
    0.0042
  )
}

export function marcher(name, solo = false) {
  const p = plate(solo ? 407 : 83, solo ? 1 : 0.34)
  for (const side of [-1, 1]) {
    const x = side * 0.092
    p.tube(
      [
        [x * 0.76, 0.91, 0],
        [x * 0.91, 0.52, -0.008],
        [x, 0.12, 0.005],
      ],
      0.069,
      c.pants,
      false,
      0.029
    )
    p.oval([x, 0.077, 0.051], [0.071, 0.064, 0.137], c.boot)
  }
  p.skin(63, 47, 0.022, c.coat, (u, v) => {
    const a = tau * u,
      nx = Math.cos(a),
      nz = Math.sin(a),
      y = 0.84 + 0.662 * v
    const width = 0.133 + 0.091 * Math.sin(v * 1.43) - 0.043 * Math.max(0, (v - 0.87) / 0.13)
    const x = nx * width,
      sash = 1.124 - 0.52 * x
    return [
      x,
      y,
      nz * (0.118 + 0.045 * Math.sin(v * Math.PI)),
      nx,
      0.09,
      nz,
      y < sash - 0.064 ? c.pants : y < sash + 0.038 && nz > -0.2 ? c.cream : c.coat,
    ]
  })
  p.oval([0, 1.49, 0], [0.076, 0.095, 0.074], c.shade)
  head(p, solo)
  for (const side of [-1, 1]) {
    p.oval([0.083 * side, 1.647, -0.011], [0.014, 0.029, 0.018], c.face, 3)
    p.tube(
      [
        [0.09 * side, 1.731, 0.014],
        [0.074 * side, 1.63, 0.023],
        [0.041 * side, 1.55, 0.014],
      ],
      0.007,
      c.band,
      false,
      0.006
    )
    const elbow = [0.266 * side, 1.265, 0.118],
      wrist = [side * 0.051, side === 1 ? 1.625 : 1.556, 0.268]
    p.sleeve([0.17 * side, 1.449, 0], elbow, 0.082, 0.054, c.coat)
    const cuff = elbow.map((v, i) => mix(v, wrist[i], 0.18))
    p.sleeve(elbow, cuff, 0.054, 0.05, c.coat)
    p.sleeve(cuff, wrist, 0.055, 0.03, c.cream)
    p.oval(wrist, [0.033, 0.036, 0.043], c.cream, 3)
    if (solo)
      for (let i = 0; i < 3; i++)
        p.tube(
          [
            [wrist[0], wrist[1] + 0.012, wrist[2] - 0.023 + i * 0.021],
            [0.012 * side, wrist[1] + 0.038, wrist[2] - 0.021 + i * 0.022],
            [0, wrist[1] + 0.023, wrist[2] - 0.019 + i * 0.022],
          ],
          0.008,
          c.cream
        )
  }
  aussie(p, solo)
  horn(p, name, solo)
  return p.points
}
