import { useEffect, useRef, useState } from 'react'

import { mountStudy, type SoundState } from './study'

import styles from './SoundStudy.module.css'

const controls = {
  muted: 'Unmute Resonance',
  playing: 'Mute Resonance',
  loading: 'Loading brass, mute Resonance',
  error: 'Sound unavailable, retry Resonance',
}

export default function SoundStudy() {
  const [state, setState] = useState<SoundState>('muted')
  const surface = useRef<HTMLButtonElement>(null)
  const speaker = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const button = surface.current
    const canvas = button?.querySelector('canvas')
    if (button && canvas && speaker.current) return mountStudy(button, canvas, speaker.current, setState)
  }, [])

  const sounding = state === 'playing' || state === 'loading'
  return (
    <div className={styles.study}>
      <button
        ref={surface}
        type="button"
        className={styles.play}
        aria-label="Play Resonance. Hold to sustain. Drag or use arrow keys: left for chords, right for melody, up for major, down for minor."
        title="Hold to sustain · Left for chords, right for melody · Up for major, down for minor"
      >
        <canvas aria-hidden="true" />
      </button>
      <button
        ref={speaker}
        type="button"
        className={styles.sound}
        aria-label={controls[state]}
        title={controls[state]}
        aria-busy={state === 'loading'}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 9h4l5-4v14l-5-4H3z" />
          {sounding ? <path d="M16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12" /> : <path d="m16 10 5 5m0-5-5 5" />}
        </svg>
      </button>
    </div>
  )
}
