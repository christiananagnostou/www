import type { mountPlate } from './plate'

type State = 'paused' | 'playing' | 'error'
export type Transport = ReturnType<typeof connect>
const reduceMotion = '(prefers-reduced-motion: reduce)'
const now = () => performance.now() / 1000

/** The display clock carries every frame; media events keep its position and rate in sync. */
export function connect(
  canvas: HTMLCanvasElement,
  audio: HTMLAudioElement,
  src: string,
  pictureState: (s: State) => void,
  soundState: (s: State) => void
) {
  const preference = matchMedia(reduceMotion)
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  let visible = false,
    dead = false,
    intent: 'auto' | 'play' | 'pause' = 'auto',
    running = false,
    following = false
  let elapsed = 0,
    since = 0,
    frame = 0,
    pending = false,
    failed = false,
    speed = 1
  let plate: ReturnType<typeof mountPlate> | undefined
  const time = (at = now()) => elapsed + (running ? Math.max(0, at - since) * speed : 0)
  const anchor = (seconds: number, rate: number) => {
    elapsed = seconds
    since = now()
    speed = rate
  }
  const foreground = () => visible && !document.hidden
  const wanted = () => foreground() && !preference.matches && (intent === 'play' || (intent === 'auto' && !saveData))
  const detachSound = () => {
    if (following) {
      anchor(running ? time() : audio.currentTime, 1)
      following = false
    }
  }
  const mute = () => {
    detachSound()
    audio.pause()
  }
  function tick(timestamp: number) {
    if (!running) return
    plate!.draw(time(timestamp / 1000))
    frame = requestAnimationFrame(tick)
  }
  function stop() {
    if (running) {
      elapsed = time()
      since = now()
      running = false
      cancelAnimationFrame(frame)
    }
    if (!dead && !failed) pictureState('paused')
  }
  function sync() {
    if (dead) return
    if (!foreground()) mute()
    if (!wanted() || failed) return stop()
    if (!plate) {
      if (!pending) {
        pending = true
        void import('./plate')
          .then(({ mountPlate }) => {
            pending = false
            if (dead || !wanted()) return
            plate = mountPlate(canvas, time())
            canvas.dataset.ready = ''
            sync()
          })
          .catch(() => {
            pending = false
            if (!dead) {
              failed = true
              stop()
              pictureState('error')
            }
          })
      }
      return
    }
    if (!running) {
      since = now()
      running = true
      frame = requestAnimationFrame(tick)
      pictureState('playing')
    }
  }
  const motionChange = () => {
    mute()
    sync()
  }
  const observer = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting && e.intersectionRatio >= 0.15
      sync()
    },
    { threshold: 0.15 }
  )
  observer.observe(canvas.parentElement!)
  document.addEventListener('visibilitychange', sync)
  preference.addEventListener('change', motionChange)
  const align = () => {
    if (!following && Number.isFinite(audio.duration) && audio.duration) audio.currentTime = time() % audio.duration
  }
  // currentTime can move in coarse steps. Never sample it as the animation clock on every paint.
  const syncSound = () => {
    if (following) anchor(audio.currentTime, audio.paused || audio.readyState < 3 ? 0 : audio.playbackRate)
  }
  const waiting = () => {
    if (following) anchor(time(), 0)
  }
  const playing = () => {
    if (!foreground()) return mute()
    following = true
    syncSound()
    soundState('playing')
  }
  const paused = () => {
    detachSound()
    if (!dead && !audio.error) soundState('paused')
  }
  const error = () => {
    detachSound()
    if (!dead) soundState('error')
  }
  audio.addEventListener('loadedmetadata', align)
  audio.addEventListener('playing', playing)
  audio.addEventListener('seeked', syncSound)
  audio.addEventListener('ratechange', syncSound)
  audio.addEventListener('waiting', waiting)
  audio.addEventListener('pause', paused)
  audio.addEventListener('error', error)
  return {
    toggleMotion() {
      if (running) {
        intent = 'pause'
        mute()
      } else {
        intent = 'play'
        failed = false
      }
      sync()
    },
    toggleSound() {
      if (!audio.paused && !audio.error) return mute()
      if (!preference.matches) {
        intent = 'play'
        sync()
      }
      if (!audio.hasAttribute('src') || audio.error) audio.src = src
      else align()
      void audio.play().catch((e: Error) => {
        if (!dead && e.name !== 'AbortError') soundState(e.name === 'NotAllowedError' ? 'paused' : 'error')
      })
    },
    dispose() {
      dead = true
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      preference.removeEventListener('change', motionChange)
      audio.removeEventListener('loadedmetadata', align)
      audio.removeEventListener('playing', playing)
      audio.removeEventListener('seeked', syncSound)
      audio.removeEventListener('ratechange', syncSound)
      audio.removeEventListener('waiting', waiting)
      audio.removeEventListener('pause', paused)
      audio.removeEventListener('error', error)
      stop()
      mute()
      plate?.dispose()
    },
  }
}
