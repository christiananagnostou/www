import { seatOrigin, soloSeat } from './arc.mjs'
import { bikeSite } from './shore.mjs'

const yaw = -soloSeat.angle * 0.73
export const duration = 24
const [sx, , sz] = seatOrigin(soloSeat)
const atMello = (x, y, z) => [sx + x * Math.cos(yaw) + z * Math.sin(yaw), y, sz - x * Math.sin(yaw) + z * Math.cos(yaw)]
const [bikeX, , bikeZ] = bikeSite

// A closed dolly track. Eye, point of interest and lens travel together through the SAME physical set.
// The lens moves around the actual player's bell, across the brow, and beyond the shoulder.
const track = [
  [0, [0, 5.55, 22.7], [0, 0.99, 1.85], 46],
  [1.75, [-0.98, 3.45, 16.2], [-1.35, 1.32, 0.88], 42],
  [3.55, atMello(0.14, 2.38, 5.55), atMello(0, 1.51, 0.08), 41],
  [5.12, atMello(0.57, 1.79, 1.54), atMello(0.006, 1.7, 0.22), 42],
  [6.75, atMello(0.89, 1.76, 0.78), atMello(0.015, 1.69, 0.21), 42],
  [8.5, atMello(0.86, 1.85, 0.47), atMello(0.042, 1.75, 0.12), 42],
  [10.3, atMello(0.74, 1.94, 0.15), atMello(0.075, 1.81, -0.04), 41],
  [11.85, atMello(0.56, 2.035, -0.25), atMello(-0.24, 1.91, -0.6), 46],
  [13.25, [-3.05, 2.0, -1.76], [-6.6, 1.33, -7.8], 47],
  [15.1, [-3.16, 1.54, -5.35], [bikeX - 0.13, 0.94, bikeZ - 0.52], 45],
  [16.75, [-3.63, 1.18, -6.98], [bikeX, 0.64, bikeZ], 43],
  [18.15, [-2.5, 1.94, -6.59], [-6.35, 1.21, -12.0], 45],
  [19.65, [1.49, 3.94, -0.84], [-5.3, 1.3, -14.5], 46],
  [21.2, [4.43, 5.52, 8.6], [-2.1, 1.43, -6.1], 44],
  [22.95, [2.45, 5.09, 20.55], [0.33, 1.18, 1.22], 42],
].map(([t, eye, look, lens]) => [t, [...eye, ...look, lens]])

// Periodic, time-aware Hermite: continuous velocity at the splice, no duplicated endpoint frame.
const slope = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q))
export function cameraAt(seconds) {
  const t = ((seconds % duration) + duration) % duration
  const i = track.findLastIndex(([time]) => time <= t)
  const key = (offset) => {
    const n = track.length,
      j = i + offset,
      [time, values] = track[(j + n) % n]
    return [time + Math.floor(j / n) * duration, values]
  }
  const [ta, a] = key(-1),
    [tb, b] = key(0),
    [tc, c] = key(1),
    [td, d] = key(2)
  const dt = tc - tb,
    u = (t - tb) / dt,
    u2 = u * u,
    u3 = u2 * u
  const values = b.map((v, k) => {
    // Limit tangents near the head so a long travel segment cannot overshoot a measured close-up.
    const s = (c[k] - v) / dt
    return (
      (2 * u3 - 3 * u2 + 1) * v +
      (u3 - 2 * u2 + u) * dt * slope((v - a[k]) / (tb - ta), s) +
      (-2 * u3 + 3 * u2) * c[k] +
      (u3 - u2) * dt * slope(s, (d[k] - c[k]) / (td - tc))
    )
  })
  return { eye: values.slice(0, 3), look: values.slice(3, 6), lens: values[6] }
}
