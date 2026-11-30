// Conductor's view, left to right. The order and the marked part are Christian's; headcounts are illustrative.
const sections = [
  ['trumpet', 5],
  ['mello', 5],
  ['contra', 4],
  ['euph', 3],
  ['bari', 4],
]
const seats = sections.flatMap(([name, count], section) =>
  Array.from({ length: count }, (_, i) => ({ name, section, solo: name === 'mello' && i === count - 2 }))
)
export const arc = seats.map((seat, i) => {
  const span = seats.length - 1 + (sections.length - 1) * 0.25
  const angle = (((i + seat.section * 0.25) / span) * 2 - 1) * 1.13
  return { ...seat, angle }
})
export const soloSeat = arc.find((seat) => seat.solo)
export const seatOrigin = (seat) => [12.4 * Math.sin(seat.angle), 0, 10.5 * (1 - Math.cos(seat.angle))]
// Stereo and picture use the very same seats; leave headroom on each side for early reflections.
export function panFor(part) {
  const group = part === 'mello' ? [soloSeat] : arc.filter((seat) => seat.name === (part === 'inner' ? 'mello' : part))
  return (group.reduce((sum, seat) => sum + Math.sin(seat.angle), 0) / group.length) * 0.72
}
