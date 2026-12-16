import { response, type SoundingNote } from './response'
import { intonation, Phrase, type Cue } from './score'

export const FADE_OUT = 0.22
const FADE_IN = 0.32

// Two-second, pitch-aligned sustains from VSCO 2 CE (CC0, 4403009).
// Tuba, tenor trombone, F horn, soft trumpet and open trumpet, in bank order.
const roots = [58, 78, 117, 147, 175, 262, 220, 262, 588, 394, 393, 466, 588, 697]
// Give the two seats in each section different takes, so a held unison won't phase in and out.
const sections = [
  { pan: 0.15, gain: 0.95, left: [0], right: [1] }, // Tuba
  { pan: 0.38, gain: 0.59, left: [2], right: [3, 4] }, // Euphonium
  { pan: 0.57, gain: 0.46, left: [3, 4, 5], right: [6, 7] }, // Baritone
  { pan: -0.12, gain: 0.69, left: [6, 7, 8], right: [9] }, // Mellophone
  { pan: -0.44, gain: 0.4, left: [10, 12], right: [9, 11, 13] }, // Trumpet
  { pan: -0.6, gain: 0.32, left: [11, 13], right: [12] }, // Split lead
]

// Tuba, euphonium, baritone, mellophone, trumpet, split lead. Leave the whole chord underneath.
const balances = [
  [1.98, 0.65, 0.45, 0.38, 0.28, 0.18],
  [0.58, 1.83, 1.78, 0.47, 0.37, 0.24],
  [0.72, 0.59, 0.5, 1.96, 0.39, 0.28],
  [0.68, 0.57, 0.51, 0.65, 1.95, 0.72],
  [0.55, 0.45, 0.38, 0.62, 1.42, 2.04],
]

export function sectionMix(x?: number) {
  if (x === undefined) return [1, 0.98, 0.96, 1.14, 0.78, 0.61]
  const position = x * (balances.length - 1)
  const i = Math.min(Math.floor(position), balances.length - 2)
  return balances[i].map((volume, part) => volume + (balances[i + 1][part] - volume) * (position - i))
}

type Voice = SoundingNote & { tuning?: number; level: GainNode; players: AudioBufferSourceNode[] }
export type Gesture = { x: number; y: number; hover: number; pressure: number }

// Very short stereo reflections followed by a diffuse, dark tail. One room for the entire arc.
function room(context: BaseAudioContext) {
  const impulse = context.createBuffer(2, Math.round(context.sampleRate * 1.9), context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel)
    let filtered = 0
    for (let i = Math.round(context.sampleRate * 0.028); i < data.length; i++) {
      filtered = filtered * 0.72 + (Math.random() - 0.5) * 0.28
      data[i] = filtered * (1 - i / data.length) ** 4
    }
  }
  const reverb = context.createConvolver()
  reverb.buffer = impulse
  return reverb
}

export class Ensemble {
  private readonly phrase = new Phrase()
  private readonly voices: (Voice | undefined)[] = []
  private previousVoices: (Voice | undefined)[] = []
  private changeAt = 0
  private readonly master: GainNode
  private readonly tone: BiquadFilterNode
  private readonly parts: GainNode[]
  private readonly output: GainNode
  private audible = false
  private focus?: number
  private lift = 0
  private held = false
  private previous?: Cue

  constructor(
    private readonly context: BaseAudioContext,
    private readonly bank: AudioBuffer
  ) {
    this.master = context.createGain()
    this.master.gain.value = 0
    this.tone = context.createBiquadFilter()
    this.tone.Q.value = -3
    this.parts = sections.map(() => {
      const part = context.createGain()
      part.connect(this.tone)
      return part
    })
    const presence = this.context.createBiquadFilter()
    presence.type = 'peaking'
    presence.frequency.value = 2150
    presence.Q.value = 0.68
    presence.gain.value = 3
    this.tone.connect(presence).connect(this.master)
    const wet = context.createGain()
    wet.gain.value = 0.55
    this.output = context.createGain()
    this.output.gain.value = 0
    this.master.connect(this.output)
    this.master.connect(room(context)).connect(wet).connect(this.output)
    const compressor = context.createDynamicsCompressor()
    compressor.threshold.value = -12
    compressor.ratio.value = 3
    compressor.knee.value = 8
    compressor.release.value = 0.26
    this.output.connect(compressor).connect(context.destination)
  }

  private enter(section: number, note: number, root: number, at: number): Voice {
    const { left, right, gain, pan } = sections[section]
    const hz = 440 * 2 ** ((note - 69) / 12)
    const level = this.context.createGain()
    level.gain.setValueAtTime(0, at)
    level.gain.setTargetAtTime(gain * 1.19, at, section >= 4 ? 0.045 : 0.014)
    level.gain.setTargetAtTime(gain * 0.81, at + 0.092, 0.08)
    level.gain.setTargetAtTime(gain * 1.12, at + 0.44, 0.48)
    level.gain.setTargetAtTime(gain * 0.94, at + 1.7, 0.68)
    level.connect(this.parts[section])
    const players = [left, right].map((choices, seat) => {
      const nearest = choices.reduce((a, b) => (hz * hz < roots[a] * roots[b] ? a : b))
      const player = this.context.createBufferSource()
      player.buffer = this.bank
      player.loop = true
      player.loopStart = nearest * 2 + 0.8
      player.loopEnd = player.loopStart + 1
      player.playbackRate.value = hz / roots[nearest]
      player.detune.value = intonation(note, root) * 0.7 + (seat ? 1.8 : -1.8)
      const position = this.context.createStereoPanner()
      position.pan.value = pan + (seat ? 0.18 : -0.18)
      player.connect(position).connect(level)
      player.start(at + seat * 0.013, nearest * 2)
      return player
    })
    return { note, at, mix: this.parts[section].gain, players, level }
  }

  // Schedule against the audio clock, independent of the canvas refresh rate.
  conduct(seconds: number, hand: Gesture, at: number) {
    const focus = hand.hover ? hand.x : undefined
    const lift = (0.5 - hand.y) * hand.hover
    const held = hand.pressure > 0
    this.phrase.advance(seconds, lift, held)
    const cue = this.phrase.cue

    // Moving across the arc changes only the section faders, even during a held note.
    if (!this.previous || this.focus !== focus) {
      const mix = sectionMix(focus)
      this.parts.forEach((part, i) => part.gain.setTargetAtTime(mix[i], at, 0.105))
      this.focus = focus
    }
    if (this.previous === cue && this.lift === lift && this.held === held) return
    // The scheduler runs ahead. Keep drawing the sounding chord until the next one actually starts.
    if (this.previous !== cue) {
      this.previousVoices = this.voices.slice()
      this.changeAt = at
    }
    const root = cue.notes[0] % 12
    const intensity = Math.min(1.1, cue.level * (1 + lift * 0.25) + (held ? 0.12 : 0))
    this.master.gain.setTargetAtTime(intensity ** 1.36 * 0.45, at, held ? 0.5 : 0.11)
    this.tone.frequency.setTargetAtTime(920 + 6800 * intensity ** 2 * (1 + 1.55 * lift), at, 0.15)

    const spread = held ? 1.2 : 1.8
    for (let i = 0; i < sections.length; i++) {
      const current = this.voices[i]
      const note = cue.notes[i]
      if (current && current.note !== note) {
        current.level.gain.cancelScheduledValues(at)
        current.level.gain.setTargetAtTime(0, at, 0.052)
        for (const player of current.players) player.stop(at + 0.44)
        this.voices[i] = undefined
      }
      if (!note) continue
      const voice = (this.voices[i] ??= this.enter(i, note, root, at))
      const tuning = intonation(note, root) * (held ? 1 : 0.76 + lift * 0.35)
      // Don't restart a tied note's tuning glide if neither its pitch nor its detune spread changed.
      if (voice.tuning === tuning && this.held === held) continue
      voice.tuning = tuning
      voice.players.forEach((player, seat) => {
        player.detune.setTargetAtTime(tuning + (seat ? spread : -spread), at, 0.17)
      })
    }
    this.previous = cue
    this.lift = lift
    this.held = held
  }

  readSignal() {
    const volume = this.output.gain.value
    if (!volume) return
    const now = this.context.currentTime
    const voices = now < this.changeAt ? this.previousVoices : this.voices
    const signal = response(voices, now)
    const energy = this.master.gain.value * Math.sqrt(signal.weight)
    return { ...signal, energy, volume, tempo: this.phrase.tempo }
  }

  setAudible(enabled: boolean) {
    if (this.audible === enabled) return
    this.audible = enabled
    const now = this.context.currentTime
    const gain = this.output.gain
    // Reverse an unfinished fade at its current level, including on quick scrolls.
    const level = gain.value
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(level, now)
    gain.linearRampToValueAtTime(enabled ? 1 : 0, now + (enabled ? FADE_IN : FADE_OUT))
  }
}
