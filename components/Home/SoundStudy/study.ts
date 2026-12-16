import type { Mode } from '.'
import { Ensemble } from './ensemble'
import { Garden } from './garden'
import { renderer, type Field } from './render'

const clamp = (value: number) => Math.max(0, Math.min(1, value))

export function mountStudy(button: HTMLButtonElement, canvas: HTMLCanvasElement, mode: Mode) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const garden = new Garden()
  const target = { x: 0.5, y: 0.5, hover: 0, pressure: 0 }
  const field: Field = { ...target, time: 0, seeds: garden.seeds }
  let view: ReturnType<typeof renderer>
  let ensemble: Ensemble | undefined
  let pointer: number | undefined
  let pending = 0
  let visible = false
  let frame = 0
  let last = 0
  let time = 0

  let dirty = true

  function requestDraw() {
    dirty = true
    if (!frame && view && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  function tick(now: number) {
    frame = 0
    const active = target.hover || target.pressure || field.pressure > 0.01 || garden.seeds.length
    if (!reduced.matches && now - last < (active ? 15 : 31)) return requestDraw()
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    const previousCount = garden.seeds.length
    if (previousCount) {
      garden.advance(time, time + dt, view.width, view.height, ensemble?.chime)
    }
    time += dt
    const ease = reduced.matches ? 1 : 1 - Math.exp(-12 * dt)
    for (const key of ['x', 'y', 'hover'] as const) field[key] += (target[key] - field[key]) * ease
    field.pressure += (target.pressure - field.pressure) * (reduced.matches ? 1 : 1 - Math.exp(-dt * 2.6))
    field.time = reduced.matches ? 0 : time
    if (dirty || previousCount !== garden.seeds.length || !reduced.matches) view.draw(field)
    dirty = false
    if (!reduced.matches || garden.seeds.length) frame = requestAnimationFrame(tick)
  }

  function play() {
    pending = 0
    target.pressure = 1
    if (mode === 'echo-garden') garden.plant(target, time)
    if (typeof AudioContext !== 'undefined') {
      ensemble ??= new Ensemble()
      ensemble.play(mode, target)
    }
    requestDraw()
  }

  function release() {
    window.clearTimeout(pending)
    pending = 0
    pointer = undefined
    target.pressure = 0
    if (mode === 'conductor') ensemble?.release(mode)
    requestDraw()
  }

  function move(event: PointerEvent) {
    if (!event.isPrimary) return
    const rect = canvas.getBoundingClientRect()
    target.x = clamp((event.clientX - rect.left) / rect.width)
    target.y = clamp((event.clientY - rect.top) / rect.height)
    target.hover = 1
    ensemble?.shape(mode, target)
    requestDraw()
  }

  const events = new AbortController()
  const options = { signal: events.signal }
  button.addEventListener('pointermove', move, options)
  button.addEventListener(
    'pointerleave',
    () => {
      target.hover = 0
      requestDraw()
    },
    options
  )
  button.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return
      pointer = event.pointerId
      button.setPointerCapture(pointer)
      move(event)
      // Let a vertical pan cancel a touch before the first note.
      if (event.pointerType === 'touch') pending = window.setTimeout(play, 140)
      else play()
    },
    options
  )
  button.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerId !== pointer) return
      if (pending) {
        window.clearTimeout(pending)
        play()
      }
      ensemble?.unlock()
      release()
    },
    options
  )
  button.addEventListener('lostpointercapture', release, options)
  button.addEventListener('pointercancel', release, options)
  button.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        if (!event.repeat) play()
      }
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
  button.addEventListener(
    'click',
    (event) => {
      if (event.detail === 0) {
        play()
        release()
      }
    },
    options
  )
  button.addEventListener('blur', release, options)
  window.addEventListener('blur', release, options)

  function silence() {
    release()
    ensemble?.close()
    ensemble = undefined
    garden.seeds.length = 0
    target.hover = 0
    cancelAnimationFrame(frame)
    frame = 0
  }

  function onVisibility() {
    if (visible && !document.hidden) requestDraw()
    else silence()
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    onVisibility()
  })
  observer.observe(canvas)
  const resize = new ResizeObserver(() => {
    view = renderer(canvas, mode)
    requestDraw()
  })
  resize.observe(canvas)
  document.addEventListener('visibilitychange', onVisibility, options)
  reduced.addEventListener('change', requestDraw, options)
  return () => {
    events.abort()
    observer.disconnect()
    resize.disconnect()
    silence()
  }
}
