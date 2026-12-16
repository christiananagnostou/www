import { useEffect, useRef, useState } from 'react'

import { mountStudy } from './study'

import styles from './SoundStudy.module.css'

const studies = [
  { id: 'resonance', name: 'Resonance', hint: 'Move to tune. Press to sustain a chord.' },
  { id: 'echo-garden', name: 'Echo Garden', hint: 'Tap in different places to plant notes that play one another.' },
  { id: 'conductor', name: 'The Conductor', hint: 'Hold to swell, move to shape the voices, release to resolve.' },
] as const

export type Mode = (typeof studies)[number]['id']

export default function SoundStudy() {
  const [index, setIndex] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('instrument')
    return Math.max(
      0,
      studies.findIndex(({ id }) => id === requested)
    )
  })
  const { id, name, hint } = studies[index]
  const surface = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const button = surface.current
    const canvas = button?.querySelector('canvas')
    if (button && canvas) return mountStudy(button, canvas, id)
  }, [id])

  function step(direction: number) {
    setIndex((current) => (current + direction + studies.length) % studies.length)
  }

  return (
    <div className={styles.study}>
      <button ref={surface} type="button" className={styles.play} aria-label={`Play ${name}. ${hint}`} title={hint}>
        <canvas aria-hidden="true" />
      </button>
      <div className={styles.selector}>
        <button type="button" aria-label="Previous instrument" onClick={() => step(-1)}>
          <Chevron back />
        </button>
        <span aria-live="polite" aria-atomic="true">
          {name}
        </span>
        <button type="button" aria-label="Next instrument" onClick={() => step(1)}>
          <Chevron />
        </button>
      </div>
    </div>
  )
}

function Chevron({ back = false }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={back ? 'm10 3-5 5 5 5' : 'm6 3 5 5-5 5'} />
    </svg>
  )
}
