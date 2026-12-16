import { Ensemble, FADE_OUT, horizontalReach } from './ensemble'
import { renderer } from './render'
import { tempoScale } from './score'

export type SoundState = 'muted' | 'loading' | 'playing' | 'error'

const clamp = (value: number) => Math.max(0, Math.min(1, value))

export function mountStudy(
  button: HTMLButtonElement,
  canvas: HTMLCanvasElement,
  speaker: HTMLButtonElement,
  report: (state: SoundState) => void
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const hand = { x: 0.5, y: 0.5, hover: 0, pressure: 0 }
  const field = { ...hand, time: 0, ripple: 0, energy: 0, melody: 0, low: 0, high: 0, body: 0, rim: 0 }
  const events = new AbortController()
  const options = { signal: events.signal }
  let context: AudioContext | undefined
  let ensemble: Ensemble | undefined
  let muted = true
  let lastBeat = 0
  let timer = 0
  let suspendTimer = 0
  let touchRelease = 0
  let press: PointerEvent | undefined
  let visible = false
  let draw: ReturnType<typeof renderer> | undefined
  let frame = 0
  let last = 0

  function conduct() {
    if (!context || !ensemble) return
    const now = context.currentTime
    ensemble.conduct(now - lastBeat, hand, now + 0.025)
    lastBeat = now
  }

  function requestDraw() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  function tick(now: number) {
    frame = 0
    if (!reduced.matches && now - last < (hand.hover || hand.pressure ? 15 : 31)) return requestDraw()
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    const ease = reduced.matches ? 1 : 1 - Math.exp(-12 * dt)
    const swell = reduced.matches ? 1 : 1 - Math.exp(-7 * dt)
    const signal = reduced.matches ? undefined : ensemble?.readSignal()
    const volume = signal?.volume ?? 0
    for (const key of ['x', 'y', 'hover'] as const) field[key] += (hand[key] - field[key]) * ease
    field.pressure += (hand.pressure - field.pressure) * swell
    for (const key of ['melody', 'low', 'high'] as const) {
      field[key] += (volume * (signal?.[key] ?? 0) - field[key]) * swell
    }
    field.energy += (volume * ((signal?.energy ?? 0) - 0.45) - field.energy) * ease
    field.body = volume * (signal?.body ?? 0)
    field.rim = volume * (signal?.rim ?? 0)
    if (!reduced.matches) {
      // Change speed, not position. When muted the gesture still conducts the drawing.
      const reach = horizontalReach(field)
      const pace = tempoScale(reach)
      const rate = signal ? pace + (signal.tempo / 74 - pace) * volume : pace
      const advance = dt * rate * (1 - 0.84 * field.pressure)
      field.time += advance * (1 + 0.35 * reach)
      field.ripple += advance * (1.8 + 1.2 * reach)
    }
    draw ??= renderer(canvas)
    draw(field)
    if (!reduced.matches) requestDraw()
  }

  function fadeOut(dispose = false) {
    window.clearTimeout(suspendTimer)
    const audio = context
    if (!audio) return
    ensemble?.setAudible(false)
    const stop = () => (dispose ? audio.close() : audio.suspend())
    if (ensemble && audio.state === 'running') {
      // Give the audio thread a final render block before stopping its clock.
      suspendTimer = window.setTimeout(stop, FADE_OUT * 1000 + 25)
    } else void stop()
  }

  function visibility() {
    window.clearInterval(timer)
    cancelAnimationFrame(frame)
    frame = 0
    if (!visible || document.hidden) {
      leave()
      fadeOut()
      return
    }
    window.clearTimeout(suspendTimer)
    requestDraw()
    if (!context || !ensemble) return
    ensemble.setAudible(!muted)
    void context.resume()
    lastBeat = context.currentTime
    conduct()
    timer = window.setInterval(conduct, 25)
  }

  async function enable() {
    if (!muted) return
    muted = false
    if (context) {
      if (visible && !document.hidden) {
        ensemble?.setAudible(true)
        void context.resume()
      }
      report(ensemble ? 'playing' : 'loading')
      requestDraw()
      return
    }

    try {
      report('loading')
      const audio = new AudioContext()
      context = audio
      // Resume synchronously inside the gesture, before any network work.
      const [, response] = await Promise.all([audio.resume(), fetch('/resonance-brass.mp3', options)])
      if (!response.ok) throw new Error('Could not load the brass samples')
      const bank = await audio.decodeAudioData(await response.arrayBuffer())
      if (events.signal.aborted) return
      ensemble = new Ensemble(audio, bank)
      report(muted ? 'muted' : 'playing')
      visibility()
    } catch {
      if (events.signal.aborted) return
      void context?.close()
      context = undefined
      muted = true
      report('error')
    }
  }

  function toggleSound() {
    if (muted) return void enable()
    muted = true
    ensemble?.setAudible(false)
    report('muted')
    requestDraw()
  }

  function move(event: PointerEvent) {
    if (!event.isPrimary) return
    // A resting finger sustains; once it travels, conduct until release.
    if (press && Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 9) release()
    window.clearTimeout(touchRelease)
    const rect = canvas.getBoundingClientRect()
    hand.x = clamp((event.clientX - rect.left) / rect.width)
    hand.y = clamp((event.clientY - rect.top) / rect.height)
    hand.hover = 1
    requestDraw()
  }

  function release() {
    press = undefined
    hand.pressure = 0
    requestDraw()
  }

  function leave() {
    window.clearTimeout(touchRelease)
    hand.hover = 0
    release()
  }

  function start() {
    // After an explicit mute the artwork stays playable without re-enabling audio.
    if (!context) void enable()
  }

  function pointerDown(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    button.setPointerCapture(event.pointerId)
    press = event
    hand.pressure = 1
    move(event)
    // Only a confirmed tap opts into sound; dragging can explore the drawing silently.
    if (event.pointerType !== 'touch') start()
  }

  function pointerLeave(event: PointerEvent) {
    if (!event.isPrimary) return
    if (event.pointerType === 'touch') {
      touchRelease = window.setTimeout(leave, 2800)
    } else leave()
  }

  function keyDown(event: KeyboardEvent) {
    const key = event.key
    if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (event.repeat) return
      hand.pressure = 1
      start()
    } else if (key.startsWith('Arrow')) {
      event.preventDefault()
      hand.hover = 1
      if (key === 'ArrowLeft') hand.x = clamp(hand.x - 0.1)
      if (key === 'ArrowRight') hand.x = clamp(hand.x + 0.1)
      if (key === 'ArrowUp') hand.y = clamp(hand.y - 0.1)
      if (key === 'ArrowDown') hand.y = clamp(hand.y + 0.1)
    }
    requestDraw()
  }

  function keyUp(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') release()
  }

  speaker.addEventListener('click', toggleSound, options)
  button.addEventListener('pointermove', move, options)
  button.addEventListener('pointerdown', pointerDown, options)
  // Crossing the speaker should keep the last chord until the pointer leaves the instrument.
  button.parentElement?.addEventListener('pointerleave', pointerLeave, options)
  button.addEventListener('lostpointercapture', release, options)
  button.addEventListener('pointercancel', leave, options)
  button.addEventListener('pointerup', release, options)
  button.addEventListener('click', start, options)
  button.addEventListener('keydown', keyDown, options)
  button.addEventListener('keyup', keyUp, options)
  button.addEventListener('blur', leave, options)
  window.addEventListener('blur', leave, options)

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    visibility()
  })
  observer.observe(canvas)
  const resize = new ResizeObserver(() => {
    // Rebuild the grid on the next visible frame, not while offscreen.
    draw = undefined
    requestDraw()
  })
  resize.observe(canvas)
  document.addEventListener('visibilitychange', visibility, options)
  reduced.addEventListener('change', requestDraw, options)
  return () => {
    events.abort()
    window.clearTimeout(touchRelease)
    observer.disconnect()
    resize.disconnect()
    window.clearInterval(timer)
    cancelAnimationFrame(frame)
    fadeOut(true)
  }
}
