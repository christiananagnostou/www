import { createEngraving } from './engraving'
import { duration, phraseAt } from './score'

export function mountPlate(canvas: HTMLCanvasElement, start: number) {
  const plate = createEngraving(canvas)
  const container = canvas.parentElement!
  let last = start
  const draw = (seconds: number) => {
    last = seconds
    plate.draw(phraseAt(seconds), duration)
  }
  const resize = () => {
    plate.size(container.clientWidth, container.clientHeight, window.devicePixelRatio || 1)
    draw(last)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  return { draw, dispose: () => observer.disconnect() }
}
