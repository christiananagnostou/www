import type { Mode } from '.'
import type { Point } from './garden'

// A concert B-flat chord with room for the upper voice to move.
const pitches = [233.08, 261.63, 293.66, 349.23, 392, 466.16, 523.25, 587.33]
const pitch = (y: number) => pitches[Math.min(pitches.length - 1, Math.floor((1 - y) * pitches.length))]

export class Ensemble {
  private readonly context = new AudioContext()
  private readonly output = this.context.createGain()
  private readonly brass = this.context.createPeriodicWave(
    new Float32Array(7),
    new Float32Array([0, 1, 0.58, 0.32, 0.19, 0.08, 0.035])
  )
  private chord?: { tones: OscillatorNode[]; voice: OscillatorNode; level: AudioParam; attack: number }

  constructor() {
    this.output.connect(this.context.destination)
  }

  unlock() {
    if (this.context.state !== 'running') void this.context.resume()
  }

  private tone(frequency: number, destination: AudioNode, length: number, brass = true) {
    const oscillator = this.context.createOscillator()
    if (brass) oscillator.setPeriodicWave(this.brass)
    oscillator.frequency.value = frequency
    oscillator.connect(destination)
    oscillator.start()
    oscillator.stop(this.context.currentTime + length)
    return oscillator
  }

  chime = ({ x, y }: Point, strength: number) => {
    const { context } = this
    const now = context.currentTime
    const pan = context.createStereoPanner()
    pan.pan.value = x * 1.5 - 0.75
    pan.connect(this.output)
    const note = pitch(y)
    for (const ratio of [1, 2.01, 3]) {
      const volume = context.createGain()
      const decay = 2 / ratio
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime((0.1 * strength) / (ratio * ratio), now + 0.012)
      volume.gain.exponentialRampToValueAtTime(0.0001, now + decay)
      volume.connect(pan)
      this.tone(note * ratio, volume, decay, false)
    }
  }

  play(mode: Mode, point: Point) {
    this.unlock()
    if (mode === 'echo-garden') return this.chime(point, 1)
    this.release(mode)
    const { context } = this
    const now = context.currentTime
    const swell = mode === 'conductor'
    const volume = context.createGain()
    const level = volume.gain
    const attack = now + 0.12
    volume.connect(this.output)
    level.setValueAtTime(0, now)
    level.linearRampToValueAtTime(swell ? 0.035 : 0.06, attack)
    level.setTargetAtTime(swell ? 0.094 : 0, attack, swell ? 0.65 : 1.4)
    const notes = [116.54, 174.61, 233.08, swell ? 349.23 : pitch(point.y), swell ? 311.13 : pitch(point.y) * 2]
    const tones = notes.map((note) => this.tone(note, volume, swell ? 32 : 9))
    const voice = tones[tones.length - 1]
    this.chord = { tones, voice, level, attack }
    voice.addEventListener(
      'ended',
      () => {
        if (this.chord?.voice === voice) this.chord = undefined
      },
      { once: true }
    )
    if (!swell) this.shape(mode, point)
  }

  shape(mode: Mode, { x, y }: Point) {
    if (!this.chord) return
    const { voice, level, attack } = this.chord
    const now = this.context.currentTime
    if (mode === 'resonance') {
      voice.frequency.setTargetAtTime(pitch(y) * 2, now, 0.065)
      voice.detune.setTargetAtTime((x - 0.5) * 36, now, 0.08)
    } else {
      level.setTargetAtTime(0.105 - y * 0.075, Math.max(attack, now), 0.38)
    }
  }

  release(mode: Mode) {
    if (!this.chord) return
    const { voice, level, tones, attack } = this.chord
    // Even a quick tap gets an audible suspension before E-flat resolves to D.
    const end = Math.max(attack + 0.06, this.context.currentTime)
    if (mode === 'conductor') voice.frequency.setTargetAtTime(293.66, end, 0.036)
    level.setTargetAtTime(0, end, mode === 'conductor' ? 0.39 : 0.1)
    for (const tone of tones) tone.stop(end + (mode === 'conductor' ? 3 : 0.8))
    this.chord = undefined
  }

  close() {
    this.output.gain.setTargetAtTime(0, this.context.currentTime, 0.01)
    setTimeout(() => void this.context.close(), 60)
  }
}
