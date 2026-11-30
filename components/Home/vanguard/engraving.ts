const TAU = Math.PI * 2
const ribs = 107,
  cuts = 16,
  stride = cuts + 1
const ink = ['#343536', '#494a48', '#686a64', '#90918a', '#b8b9af', '#d8d8ca', '#f0efe2', '#bd5149']
// The same engraved lines describe all three forms. Only their coordinates change.
// Conductor's left to right: 5 trumpets, 5 mellos, 4 contras, 3 euphs, 4 baris (illustrative).
const seats = [5, 5, 4, 3, 4]
const total = seats.reduce((s, n) => s + n, 0)
const fieldSeats = seats.flatMap((count, section) =>
  Array.from({ length: count }, (_, j) => ({
    u:
      (seats.slice(0, section).reduce((s, n) => s + n, 0) + j + section * 0.35) /
      (total - 1 + (seats.length - 1) * 0.35),
    marked: section === 1 && j === count - 2,
  }))
)
const mello = fieldSeats.find((seat) => seat.marked)!.u
const smooth = (a: number, b: number, x: number) => {
  const n = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return n * n * (3 - 2 * n)
}
const bell = (a: number, b: number, c: number, d: number, t: number) => smooth(a, b, t) * (1 - smooth(c, d, t))
function stock() {
  const count = ribs * stride
  const points = new Float32Array(count * 6),
    pens = new Uint8Array(count),
    texture = new Float32Array(count)
  let seed = 173
  const noise = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < ribs; i++) {
    const u = i / (ribs - 1),
      wave = Math.sin(Math.PI * u),
      theta = u * TAU - 2.65
    const x = 2 * u - 1,
      feather = wave ** 0.76 * (1 - 0.22 * u),
      grain = noise()
    for (let j = 0; j <= cuts; j++) {
      const v = j / cuts,
        k = i * stride + j,
        z = k * 6,
        side = 2 * v - 1,
        fan = Math.abs(side)
      const flare = 0.05 + 0.95 * v ** 2.55,
        r = 0.2 + 0.09 * wave
      // A rank from above, with little folds between the groups of bells.
      points[z] = 1.14 * x + 0.085 * side * x
      points[z + 1] = 0.42 - 0.68 * x * x - 0.17 * x + r * side + 0.045 * Math.cos(u * 20 * Math.PI) * v
      // Off-axis flared lip: the throat is behind the rim, not a flat concentric disc.
      points[z + 2] = 0.52 - 0.63 * v + flare * (0.86 * Math.cos(theta) - 0.25 * Math.sin(theta))
      points[z + 3] = 0.44 - 0.55 * v + flare * (0.51 * Math.sin(theta) - 0.36 * Math.cos(theta))
      // One swept quill. Its barbs start on a curved rachis and lean toward the tip.
      const fringe = (0.78 + 0.3 * grain + 0.085 * Math.sin(51 * u)) * fan
      const barb = Math.sin(Math.PI * fan) * feather
      points[z + 4] =
        -0.78 +
        1.5 * u +
        0.11 * Math.sin(TAU * u) +
        feather * (0.32 * Math.sign(side) * fringe + 0.31 * fringe) +
        0.1 * barb
      points[z + 5] =
        0.75 -
        1.53 * u +
        0.18 * Math.sin(TAU * u) +
        feather * (0.29 * Math.sign(side) * fringe - 0.29 * fringe) -
        0.18 * barb
      const grit = noise()
      texture[k] = grit
      // Each cut keeps its own ink. Reassigning moving cuts to discrete pens makes them flicker.
      const light =
        0.32 +
        0.19 * ((Math.cos(theta - 0.24) + 1) * 0.5) ** 3 +
        0.12 * v * v +
        0.09 * wave +
        0.15 * ((Math.cos(TAU * u) + 1) * 0.5) +
        0.2 * (grit - 0.5) +
        0.05 * grain
      pens[k] = Math.abs(u - mello) < 0.008 && j > 3 ? 7 : Math.min(6, Math.floor(light * 8))
    }
  }
  return { points, pens, texture }
}
const plate = stock()

function context2D(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas is unavailable')
  return context
}

export function createEngraving(canvas: HTMLCanvasElement) {
  const ctx = context2D(canvas),
    fillPath = ctx.fill.bind(ctx)
  const coords = new Float32Array(ribs * stride * 2)
  let w = 0,
    h = 0,
    ratio = 0,
    paper: CanvasGradient
  function size(width: number, height: number, dpr: number) {
    const scale = Math.min(2, dpr)
    if (!(width > 0 && height > 0) || (w === width && h === height && ratio === scale)) return
    w = width
    h = height
    ratio = scale
    canvas.width = Math.max(1, Math.round(w * ratio))
    canvas.height = Math.max(1, Math.round(h * ratio))
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    paper = ctx.createRadialGradient(w * 0.43, h * 0.45, 0, w * 0.45, h * 0.52, Math.max(w, h) * 0.77)
    paper.addColorStop(0, '#242525')
    paper.addColorStop(0.65, '#141617')
    paper.addColorStop(1, '#0f1011')
  }
  function draw({ t, energy, pitch }: { t: number; energy: number; pitch: number }, duration: number) {
    if (!w || !h) return
    const phase = t / duration,
      orbit = phase * TAU
    // The camera carries the line. A phrase may open the material slightly, never move the camera.
    const rim = bell(0.055, 0.27, 0.42, 0.62, phase)
    const plume = bell(0.43, 0.62, 0.77, 0.988, phase) * (1 - rim)
    const arc = 1 - rim - plume,
      breath = (energy - 0.5) * 0.045
    const scale = Math.min(w * 0.53, h * 0.78) * (1 + rim * 0.12 + plume * 0.035)
    const widescreen = Math.max(1, (w / h) * 0.82),
      cx = w * (0.49 + 0.035 * Math.sin(orbit)),
      cy = h * (0.49 + 0.028 * Math.cos(orbit))
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, w, h)
    const paths = ink.map(() => new Path2D()),
      marks = new Path2D(),
      dust = new Path2D()
    for (let i = 0; i < ribs; i++) {
      const u = i / (ribs - 1),
        sway = 0.06 * Math.sin(Math.PI * u) * Math.sin(orbit * 2 + u * 3),
        curl = 0.045 * plume * Math.sin(orbit + 4 * u),
        solid = i % 5 === 0 || Math.abs(u - mello) < 0.008
      for (let j = 0; j <= cuts; j++) {
        const k = i * stride + j,
          p = k * 6,
          v = j / cuts,
          edge = v * v
        const x = plate.points[p] * arc * widescreen + plate.points[p + 2] * rim + plate.points[p + 4] * plume
        const y = plate.points[p + 1] * arc + plate.points[p + 3] * rim + plate.points[p + 5] * plume
        const bend = sway * (0.4 + 0.6 * v)
        coords[k * 2] = cx + scale * (x * (0.97 + breath) + bend * (rim + plume) + curl * v)
        coords[k * 2 + 1] = cy + scale * (y * (0.95 + 1.4 * breath) - bend)
        if (j === 0) continue
        const grit = plate.texture[k]
        if (!solid && grit < 0.16) continue
        const path = paths[plate.pens[k]],
          prev = k * 2 - 2,
          length = solid || grit > 0.44 ? 1 : 1 - arc
        // Broken lines in formation grow back into the bell, rather than blinking on.
        if (length <= 0) continue
        path.moveTo(coords[prev], coords[prev + 1])
        path.lineTo(
          coords[prev] + length * (coords[k * 2] - coords[prev]),
          coords[prev + 1] + length * (coords[k * 2 + 1] - coords[prev + 1])
        )
        if (grit > 0.973) marks.rect(coords[k * 2], coords[k * 2 + 1], 1, 0.82)
        if (grit > 0.44 && grit < 0.62) {
          const spread = 1 + 9 * edge,
            dx = (plate.texture[i * stride + cuts - j] - 0.5) * spread
          dust.rect(coords[k * 2] + dx, coords[k * 2 + 1] + (grit - 0.53) * spread * 3, 0.7, 0.7)
        }
      }
    }
    // Fine ridges describe the mouth of the bell; the center rail becomes the plume's spine.
    for (const j of [0, 5, 8, 12, 15, 16]) {
      const path = paths[j === cuts ? 5 : j === 8 ? 3 : 0]
      for (let i = 1; i < ribs; i++) {
        const length = (i % 5 > 2 ? 1 - smooth(0.55, 0.92, arc) : 1) * (j !== 8 ? 1 - smooth(0.32, 0.73, plume) : 1)
        if (length <= 0) continue
        const k = (i * stride + j) * 2,
          last = k - 2 * stride
        path.moveTo(coords[last], coords[last + 1])
        path.lineTo(
          coords[last] + length * (coords[k] - coords[last]),
          coords[last + 1] + length * (coords[k + 1] - coords[last + 1])
        )
      }
    }
    const gauge = Math.max(0.72, Math.min(1.25, scale / 145))
    ctx.fillStyle = '#77786e'
    fillPath(dust)
    for (let i = 0; i < paths.length; i++) {
      ctx.strokeStyle = ink[i]
      // A shrinking silver cut must disappear to zero, not pop off as a round dot.
      ctx.lineCap = i === 7 ? 'round' : 'butt'
      ctx.lineWidth = (i === 7 ? 1.32 : 0.49 + i * 0.11) * gauge
      ctx.stroke(paths[i])
    }
    ctx.fillStyle = ink[6]
    fillPath(marks)
    // The upper brass only steers this reflection. Slide along the ribs instead of hopping between them.
    const at = (mello + 0.26 * (pitch - 0.48)) * (ribs - 1),
      reach = 3.5 + 2 * energy,
      spine = smooth(0.25, 0.8, plume)
    const edgeAt = (id: number) => coords[id] + spine * (coords[id - cuts] - coords[id])
    ctx.beginPath()
    for (let j = 0; j <= 12; j++) {
      const pos = at + (j / 6 - 1) * reach,
        rib = Math.floor(pos),
        f = pos - rib,
        k = (rib * stride + cuts) * 2
      const x = (1 - f) * edgeAt(k) + f * edgeAt(k + 2 * stride),
        y = (1 - f) * edgeAt(k + 1) + f * edgeAt(k + 2 * stride + 1)
      if (j === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = '#d3cfc0'
    ctx.lineWidth = 1.12 * gauge
    ctx.stroke()
    // In the wide formation, the small tilted mouths read as five sections rather than a generic waveform.
    if (arc > 0.02) {
      ctx.globalAlpha = smooth(0.02, 0.8, arc)
      const radius = Math.max(1.8, scale * 0.029)
      for (const { u, marked } of fieldSeats) {
        const k = (Math.round(u * (ribs - 1)) * stride + 6) * 2,
          x = coords[k],
          y = coords[k + 1]
        ctx.beginPath()
        ctx.ellipse(x, y, radius, radius * 0.61, -0.5, 0, TAU)
        ctx.fillStyle = '#151617'
        ctx.fill()
        ctx.strokeStyle = marked ? ink[7] : ink[4]
        ctx.lineWidth = marked ? 1.55 : 0.9
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
  }
  return { size, draw }
}
