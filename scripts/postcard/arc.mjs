// Conductor's view, left to right. The order and the marked part are Christian's; headcounts are illustrative.
const sections = [
  ['trumpet', 5, 4.8],
  ['mello', 5, 7.4],
  ['contra', 4, 11],
  ['euph', 3, 8.8],
  ['bari', 4, 7.1],
]
const seats = sections.flatMap(([name, count, radius], section) =>
  Array.from({ length: count }, (_, i) => ({ name, radius, section, solo: name === 'mello' && i === count - 2 }))
)
export const arc = seats.map((seat, i) => {
  const span = seats.length - 1 + (sections.length - 1) * 0.25
  const angle = (((i + seat.section * 0.25) / span) * 2 - 1) * 1.13
  return { ...seat, angle, x: 240 + 239 * Math.sin(angle), y: 118 + 109 * (1 - Math.cos(angle)) }
})
export const soloSeat = arc.find((seat) => seat.solo)
// Stereo and picture use the very same seats; leave headroom on each side for early reflections.
export function panFor(part) {
  const group = part === 'mello' ? [soloSeat] : arc.filter((seat) => seat.name === (part === 'inner' ? 'mello' : part))
  return (group.reduce((sum, seat) => sum + Math.sin(seat.angle), 0) / group.length) * 0.72
}
