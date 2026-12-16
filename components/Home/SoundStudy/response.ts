export type SoundingNote = { note: number; at: number; rate: number }

// A note lights the inner weave first and the rim a little later. Sample the
// envelope on the audio clock: ties keep their start time, even during a hold.
const bloom = (t: number) => (t > 0 && t < 1 ? Math.sin(t * Math.PI) ** 2 : 0)

export function response(voices: readonly (SoundingNote | undefined)[], now: number, lead: number) {
  let body = 0
  let rim = 0
  let weight = 0
  let low = 0
  let high = 0
  let melody = 0
  for (let i = 0; i < voices.length; i++) {
    const voice = voices[i]
    if (!voice || voice.at > now) continue
    const age = (now - voice.at) * voice.rate
    const gain = i === 5 ? lead : 1
    body += gain * bloom(age / 0.22)
    rim += gain * bloom((age - 0.09) / 0.36)
    weight += gain
    if (i < 3) low += (60 - voice.note) / 48
    if (i === 3) melody = (voice.note - 65) / 6
    if (i > 3) high += (gain * (voice.note - 60)) / 36
  }
  return { body: Math.sqrt(body), rim: Math.sqrt(rim), weight, low, high, melody }
}
