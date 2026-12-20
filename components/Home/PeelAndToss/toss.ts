import { aimedVelocity, distance, pose, releaseVelocity, trajectory } from './shot'
import type { Point, Rim, Sample } from './shot'

import styles from './PeelAndToss.module.css'

function center(el: HTMLElement) {
  const { x, y, width, height } = el.getBoundingClientRect()
  return { x: x + width / 2, y: y + height / 2 }
}

function point(event: PointerEvent) {
  return { x: event.clientX, y: event.clientY, time: event.timeStamp }
}

function followsPage(start: Point, x: number, y: number) {
  return Math.abs(x - start.x) < Math.abs(y - start.y) * 0.32
}

// Keep the ball visible above a fingertip, including at the start of its flight.
function lift(event: PointerEvent, travel: number) {
  return event.pointerType === 'touch' ? Math.min(34, travel * 0.65) : 0
}

type Drag = {
  id: number
  source: HTMLElement
  start: Sample
  samples: Sample[]
  angle: number
  rim?: Rim
}

export function mountToss(court: HTMLElement) {
  const basket = court.querySelector<HTMLElement>(`.${styles.basket}`)!
  const ball = court.querySelector<HTMLButtonElement>('button')!
  const flyer = court.querySelector<HTMLElement>(`.${styles.throw}`)!
  const score = court.querySelector('output')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  const { signal } = controller
  let drag: Drag | undefined
  let flight: Animation | undefined
  let peeled: HTMLElement | undefined
  let ignoreClick: HTMLElement | undefined
  let streak = 0

  function reset() {
    if (!drag && !peeled) return
    flight?.cancel()
    flight = undefined
    peeled?.removeAttribute('data-peeled')
    peeled = undefined
    drag = undefined
    court.removeAttribute('data-playing')
    basket.removeAttribute('style')
    flyer.replaceChildren()
    flyer.removeAttribute('style')
  }

  function peel(source: HTMLElement): Rim {
    const box = basket.getBoundingClientRect()
    const rim = { x: box.x + box.width / 2, y: box.y + box.height * 0.17, width: box.width }
    // A phone can fit the logo but not the target. Bring the real basket
    // into reach for this throw instead of scrolling under the player's finger.
    if (box.bottom > window.innerHeight - 12 || box.top < 56) {
      rim.y = Math.max(80, Math.min(window.innerHeight - box.height - 12, rim.y))
      Object.assign(basket.style, { position: 'fixed', top: rim.y + 'px', left: rim.x + 'px', width: box.width + 'px' })
    }

    if (source.dataset.peel === 'project') {
      flyer.append(source.firstElementChild!.cloneNode(true))
      flyer.style.setProperty('--toss-fold', '0')
    }
    flyer.toggleAttribute('data-baseball', source.dataset.peel === 'giants' || source.hasAttribute('data-baseball'))
    peeled = source
    source.setAttribute('data-peeled', '')
    court.setAttribute('data-playing', '')
    return rim
  }

  function launch(source: HTMLElement, from: Point, rim: Rim, velocity: Point, angle = 0, raised = 0) {
    drag = undefined
    const { hit, frames, duration } = trajectory(from, rim, velocity, angle, raised)
    const baseball = flyer.hasAttribute('data-baseball')
    flyer.style.setProperty('--toss-fold', '1')
    flight = flyer.animate(reduced.matches ? [{ opacity: 0 }] : frames, reduced.matches ? 1 : duration)
    flight.onfinish = () => {
      streak = hit ? streak + 1 : 0
      score.value = hit ? `×${streak}` : ''
      score.toggleAttribute('data-baseball', hit && baseball)
      score.setAttribute('aria-label', hit ? `Basket! Streak: ${streak}` : 'Miss')
      if (source === ball && hit && baseball) setBaseball(false)
      reset()
      if (!reduced.matches) {
        source.animate([{ opacity: 0.18 }, { opacity: 1 }], 160)
        if (hit) basket.animate([{ rotate: '0deg' }, { rotate: '4deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], 280)
      }
    }
  }

  function setBaseball(enabled: boolean) {
    ball.toggleAttribute('data-baseball', enabled)
    ball.setAttribute('aria-label', enabled ? 'Toss Giants baseball' : 'Toss paper ball')
  }

  function press(event: PointerEvent) {
    if (
      drag ||
      flight ||
      event.button !== 0 ||
      !event.isPrimary ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    const source = event.currentTarget as HTMLElement
    source.setPointerCapture(event.pointerId)
    const start = point(event)
    drag = {
      source,
      id: event.pointerId,
      start,
      samples: [start],
      angle: 0,
    }
  }

  function move(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const now = point(event)
    const travel = distance(drag.start, now)
    if (!drag.rim) {
      if (travel < (event.pointerType === 'touch' ? 10 : 5)) return
      if (event.pointerType === 'touch' && drag.source !== ball && followsPage(drag.start, now.x, now.y)) return
      drag.rim = peel(drag.source)
      ignoreClick = drag.source
    }
    const samples = drag.samples
    samples.push(now)
    while (samples.length > 2 && now.time - samples[0].time > 70) samples.shift()
    drag.angle = Math.min(travel, 135) * 0.65
    flyer.style.transform = pose({ x: now.x, y: now.y - lift(event, travel) }, drag.angle)
    if (flyer.firstElementChild)
      flyer.style.setProperty('--toss-fold', String(Math.min(1, Math.max(0, (travel - 26) / 96))))
  }

  // Browsers can claim a steep diagonal as a vertical pan before a captured
  // pointer reaches the basket. Keep this exception on the stickers only.
  function keepPeeling(event: TouchEvent) {
    if (!drag || drag.source !== event.currentTarget || event.touches.length !== 1 || !event.cancelable) return
    const touch = event.touches[0]
    if (drag.rim || !followsPage(drag.start, touch.clientX, touch.clientY)) event.preventDefault()
  }

  function release(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const end = point(event)
    if (!drag.rim) {
      if (drag.source === ball) {
        ignoreClick = ball
        lob(Math.min(1.5, 0.36 + (end.time - drag.start.time) / 500))
      }
      drag = undefined
      return
    }
    const velocity = releaseVelocity(drag.samples, end)
    launch(drag.source, end, drag.rim, velocity, drag.angle, lift(event, distance(end, drag.start)))
  }

  function lob(power: number) {
    const start = center(ball)
    const rim = peel(ball)
    launch(ball, start, rim, aimedVelocity(start, rim, power))
  }

  function click(event: MouseEvent) {
    if (ignoreClick && event.detail && ignoreClick.contains(event.target as Node)) {
      event.preventDefault()
      event.stopPropagation()
      ignoreClick = undefined
      return
    }
    if (drag || flight) return
    const source = event.currentTarget as HTMLElement
    if (source.dataset.peel === 'giants') {
      setBaseball(true)
      ball.focus({ preventScroll: true })
      court.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' })
    } else if (source === ball && event.detail === 0) {
      // Preserve a non-timed alternative for keyboard and assistive activation.
      lob(1)
    }
  }

  for (const source of document.querySelectorAll<HTMLElement>('[data-peel]')) {
    if (source !== ball) source.addEventListener('touchmove', keepPeeling, { passive: false, signal })
    source.addEventListener('pointerdown', press, { signal })
    source.addEventListener('pointermove', move, { signal })
    source.addEventListener('pointerup', release, { signal })
    source.addEventListener(
      'lostpointercapture',
      () => {
        if (drag?.source === source) reset()
      },
      { signal }
    )
    source.addEventListener('click', click, { capture: true, signal })
    source.closest('a')?.addEventListener(
      'dragstart',
      (event) => {
        if (drag?.source === source) event.preventDefault()
      },
      { signal }
    )
  }
  window.addEventListener(
    'pointerdown',
    () => {
      ignoreClick = undefined
    },
    { capture: true, signal }
  )
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') reset()
    },
    { signal }
  )
  window.addEventListener('blur', reset, { signal })
  window.addEventListener('resize', reset, { signal })
  return () => {
    controller.abort()
    reset()
  }
}
