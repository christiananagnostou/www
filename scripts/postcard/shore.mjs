import { curve, ink as c, plate, tau } from './ink.mjs'

export const bikeSite = [-5.2, 0, -8.4]
export const pathX = (z) => -4.4 + 0.15 * z + 0.0045 * z * z
const deck = (x) => 1.65 + 2.85 * Math.exp(-((x - 14) ** 2) / 560)

function bicycle() {
  const p = plate(281, 1)
  const rear = [-0.55, 0.355, 0],
    front = [0.55, 0.355, 0],
    hub = [-0.11, 0.305, 0]
  for (const [x, y, z] of [rear, front]) {
    const ring = (r) => curve(82, (t) => [x + r * Math.cos(t * tau), y + r * Math.sin(t * tau), z])
    p.tube(ring(0.35), 0.021, c.wheel, false, 0.014)
    p.tube(ring(0.325), 0.007, c.rim, true, 0.009)
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24
      p.tube(
        [
          [x, y, z + (i % 2 ? 0.035 : -0.035)],
          [x + 0.324 * Math.cos(a), y + 0.324 * Math.sin(a), z],
        ],
        0.0016,
        c.rim,
        false,
        0.012
      )
    }
  }
  const seat = [-0.25, 0.79, 0],
    head = [0.36, 0.81, 0],
    frame = [142, 112, 86]
  for (const [a, b, r] of [
    [hub, seat, 0.02],
    [seat, head, 0.022],
    [hub, head, 0.027],
    [head, front, 0.015],
    [rear, seat, 0.01],
    [rear, hub, 0.012],
  ])
    p.tube([a, b], r, frame)
  p.tube([seat, [-0.286, 0.915, 0]], 0.012, c.wheel)
  p.oval([-0.295, 0.931, 0], [0.097, 0.018, 0.041], c.wheel, 2)
  p.tube([head, [0.34, 0.88, 0], [0.435, 0.895, 0]], 0.015, c.darkMetal)
  for (const side of [-1, 1]) {
    p.tube(
      [
        [0.435, 0.895, 0],
        [0.443, 0.895, side * 0.19],
        [0.504, 0.868, side * 0.207],
        ...curve(16, (t) => [
          0.44 + 0.076 * Math.cos((t - 0.07) * Math.PI),
          0.825 - 0.061 * Math.sin((t - 0.07) * Math.PI),
          side * 0.213,
        ]),
      ],
      0.013,
      c.wheel
    )
    p.tube([hub, [hub[0] + 0.076 * side, hub[1] + 0.06 * side, 0.056 * side]], 0.009, c.darkMetal)
  }
  return p.points
}

export function addShore(place) {
  place(bicycle(), bikeSite, -0.24)
  const bridge = plate(12, 0.5)
  for (const z of [-55, -56.8]) {
    for (const [h, r, col] of [
      [0, 0.24, [104, 114, 108]],
      [0.38, 0.047, [163, 164, 146]],
      [0.55, 0.042, c.rim],
    ]) {
      bridge.tube(
        curve(90, (t) => {
          const x = -72 + 144 * t
          return [x, deck(x) + h, z]
        }),
        r,
        col,
        false,
        0.1
      )
    }
    for (let x = -63; x <= 63; x += 5.5) {
      const top = deck(x)
      for (const offset of [-0.38, 0.38])
        bridge.tube(
          [
            [x + offset, -0.4, z],
            [x + offset, top - 0.1, z],
          ],
          0.15,
          c.rim,
          false,
          0.16
        )
      bridge.tube(
        [
          [x - 0.65, top - 0.27, z],
          [x + 0.65, top - 0.27, z],
        ],
        0.16,
        c.rim,
        false,
        0.16
      )
      bridge.tube(
        [
          [x, top, z],
          [x, top + 0.7, z],
        ],
        0.04,
        c.rim,
        false,
        0.12
      )
    }
  }
  place(bridge.points)

  const shore = plate(1281),
    rnd = shore.rand
  for (let i = 0; i < 9200; i++) {
    const z = rnd() * 17 - 18.6,
      x = pathX(z) + (rnd() - 0.5) * 2.1
    shore.dot(x, 0.008 + rnd() * 0.006, z, 0.002 + rnd() * 0.007, [125, 120, 102])
  }
  for (let i = 0; i < 440; i++) {
    const z = rnd() * 16 - 18.2,
      x = pathX(z) + (rnd() < 0.5 ? -1 : 1) * (1.45 + 5 * rnd()),
      blades = 3 + Math.floor(rnd() * 5)
    for (let j = 0; j < blades; j++) {
      const h = 0.065 + 0.25 * rnd() ** 2,
        dx = (rnd() - 0.5) * h,
        dz = (rnd() - 0.5) * h
      for (let k = 0; k < 8; k++)
        shore.dot(x + dx * (k / 7) ** 1.4, (k * h) / 7, z + dz * (k / 7) ** 1.4, 0.014 - (0.009 * k) / 7, c.grass)
    }
  }
  for (const seat of [
    [-4.58, 0, -9.0],
    [-6.64, 0, -11.1],
    [-8.95, 0, -13.2],
  ]) {
    const [x, , z] = seat
    shore.tube(
      [
        [x, 0, z],
        [x + 0.05, 0.78, z],
      ],
      0.035,
      [105, 94, 73],
      false,
      0.018
    )
  }
  place(shore.points)

  // A small colonnade on the field's edge, not a claim that there are ruins on the Bay Trail.
  const pillars = plate(61, 0.68)
  for (let i = 0; i < 5; i++) {
    const x = 8.8 + i * 1.25,
      z = -10.4 - i * 0.32
    pillars.skin(63, 37, 0.072, [157, 150, 124], (u, v) => {
      const a = u * tau,
        r = (0.21 - 0.035 * v) * (1 + 0.075 * Math.cos(16 * a))
      return [x + r * Math.cos(a), 0.13 + 2.8 * v, z + r * Math.sin(a), Math.cos(a), 0.02, Math.sin(a)]
    })
    pillars.oval([x, 2.97, z], [0.29, 0.12, 0.29], [170, 157, 132])
    pillars.oval([x, 0.14, z], [0.29, 0.13, 0.29], [137, 133, 110])
  }
  pillars.tube(
    [
      [8.45, 3.12, -10.31],
      [14.18, 3.12, -11.8],
    ],
    0.145,
    [163, 152, 125],
    false,
    0.075
  )
  place(pillars.points)

  // Isolated coast redwoods on one flank of a clearing. Sky, not a tunnel of trunks.
  for (const [seed, x, z, h] of [
    [30, -15, -11, 6.4],
    [42, -18, -15, 8.7],
    [51, 17, 1, 6.8],
  ]) {
    const tree = plate(seed),
      r = tree.rand
    tree.tube(
      [
        [0, 0, 0],
        [0.05, h * 0.7, -0.07],
        [0.01, h, 0],
      ],
      0.09,
      [100, 85, 68],
      false,
      0.063
    )
    for (let i = 0; i < 160; i++) {
      const t = r() ** 0.72,
        a = tau * r(),
        length = 0.2 + h * 0.205 * (1 - t) ** 0.74 * (0.57 + 0.43 * r())
      const y = h * (0.24 + 0.75 * t)
      for (let j = 0; j < 72; j++) {
        const f = r(),
          s = length * f,
          spread = 0.26 * (1 - f) * length
        tree.dot(
          Math.cos(a) * s + (r() - 0.5) * spread,
          y - 0.28 * Math.sin(Math.PI * f) * length + 0.09 * s + (r() - 0.5) * spread,
          Math.sin(a) * s + (r() - 0.5) * spread,
          0.043 + 0.05 * r(),
          [91, 115, 91]
        )
      }
    }
    place(tree.points, [x, 0, z])
  }
}
