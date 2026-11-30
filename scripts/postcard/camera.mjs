// Open-gate coordinates, measured on the photographer's 1024px-wide proof.
// The optical path passes across the line on the way in and under the plume on the way back.
export const duration = 24
export const fps = 60
export const width = 768,
  height = 432
export function cameraAt(seconds) {
  const phase = (2 * Math.PI * (((seconds % duration) + duration) % duration)) / duration
  const travel = (1 - Math.cos(phase)) / 2,
    arc = Math.sin(phase)
  return {
    x: 523 + 164 * travel + 42 * arc,
    y: 278 + 15 * travel - 14 * arc,
    span: 724 * (298 / 724) ** travel,
    wind: 0.65 * Math.sin(phase * 3) + 0.28 * Math.sin(phase * 5 + 0.45),
  }
}
