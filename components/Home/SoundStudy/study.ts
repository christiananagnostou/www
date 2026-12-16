import { Ensemble } from './ensemble'
import { renderer } from './render'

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
  const field = { ...hand, time: 0, energy: 0, melody: 0 }
  const events = new AbortController()
  const options = { signal: events.signal }
  let context: AudioContext | undefined
  let ensemble: Ensemble | undefined
  let muted = true
  let lastBeat = 0
  let timer = 0
  let touchRelease = 0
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
    if (!frame && draw && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  function tick(now: number) {
    frame = 0
    if (!reduced.matches && now - last < (hand.hover || hand.pressure ? 15 : 31)) return requestDraw()
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    const ease = reduced.matches ? 1 : 1 - Math.exp(-12 * dt)
    const swell = reduced.matches ? 1 : 1 - Math.exp(-3.5 * dt)
    const phrase = muted ? undefined : ensemble?.phrase
    const mello = phrase?.cue[6]
    for (const key of ['x', 'y', 'hover'] as const) field[key] += (hand[key] - field[key]) * ease
    field.pressure += (hand.pressure - field.pressure) * swell
    field.melody += ((mello ? (mello - 65) / 6 : 0) - field.melody) * swell
    field.energy += ((phrase ? phrase.cue[1] - 0.5 : 0) - field.energy) * swell
    if (!reduced.matches) field.time += (dt * (phrase?.tempo ?? 74)) / 74
    draw?.(field)
    if (!reduced.matches) requestDraw()
  }

  function visibility() {
    window.clearInterval(timer)
    cancelAnimationFrame(frame)
    frame = 0
    if (!visible || document.hidden) {
      leave()
      void context?.suspend()
      return
    }
    requestDraw()
    if (!context || !ensemble) return
    void context.resume()
    lastBeat = context.currentTime
    conduct()
    timer = window.setInterval(conduct, 25)
  }

  async function enable() {
    if (!muted) return
    muted = false
    if (context) {
      ensemble?.mute(false)
      if (visible) void context.resume()
      report(ensemble ? 'playing' : 'loading')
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
      ensemble.mute(muted)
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

  speaker.addEventListener(
    'click',
    () => {
      if (muted) return void enable()
      muted = true
      ensemble?.mute(true)
      report('muted')
      requestDraw()
    },
    options
  )

  function move(event: PointerEvent) {
    if (!event.isPrimary) return
    window.clearTimeout(touchRelease)
    const rect = canvas.getBoundingClientRect()
    hand.x = clamp((event.clientX - rect.left) / rect.width)
    hand.y = clamp((event.clientY - rect.top) / rect.height)
    hand.hover = 1
    requestDraw()
  }

  function release() {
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

  button.addEventListener('pointermove', move, options)
  button.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return
      button.setPointerCapture(event.pointerId)
      hand.pressure = 1
      move(event)
      // Touch waits for a confirmed tap so scrolling past the card stays silent.
      if (event.pointerType !== 'touch') start()
    },
    options
  )
  button.addEventListener(
    'pointerleave',
    (event) => {
      if (!event.isPrimary) return
      if (event.pointerType === 'touch') {
        touchRelease = window.setTimeout(leave, 2800)
      } else leave()
    },
    options
  )
  button.addEventListener('lostpointercapture', release, options)
  button.addEventListener('pointercancel', leave, options)
  button.addEventListener('pointerup', release, options)
  button.addEventListener('click', start, options)
  button.addEventListener(
    'keydown',
    (event) => {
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
    },
    options
  )
  button.addEventListener(
    'keyup',
    (event) => {
      if (event.key === 'Enter' || event.key === ' ') release()
    },
    options
  )
  button.addEventListener('blur', leave, options)
  window.addEventListener('blur', leave, options)

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    visibility()
  })
  observer.observe(canvas)
  const resize = new ResizeObserver(() => {
    draw = renderer(canvas)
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
    void context?.close()
  }
}
