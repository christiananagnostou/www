import * as m from 'framer-motion/m'
import { useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'

import { postcard } from '../../lib/home/postcard'
import poster from '../../public/postcards/marble-to-redwoods.webp'
import { fade } from '../animation'

import styles from './Postcard.module.css'

const { film, title, description, duration, heading } = postcard
const reducedMotion = '(prefers-reduced-motion: reduce)'

function PlaybackMark({ playing = false }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="currentColor">
      <path
        d={
          playing
            ? 'M6.5 5h3.5v14H6.5zm7.5 0h3.5v14H14z'
            : 'M7.5 4.7a.8.8 0 0 1 1.2-.7l11 7.3a.85.85 0 0 1 0 1.4L8.7 20a.8.8 0 0 1-1.2-.7z'
        }
      />
    </svg>
  )
}

export default function Postcard() {
  const media = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'idle' | 'playing' | 'ended' | 'error'>('idle')
  const playing = state === 'playing'
  const action = playing ? 'Pause' : state === 'ended' ? 'Replay' : state === 'error' ? 'Retry' : 'Play'

  useEffect(() => {
    const player = media.current
    const preference = window.matchMedia(reducedMotion)
    const pauseIfNeeded = () => {
      if (document.hidden || preference.matches) player?.pause()
    }
    document.addEventListener('visibilitychange', pauseIfNeeded)
    preference.addEventListener('change', pauseIfNeeded)
    return () => {
      document.removeEventListener('visibilitychange', pauseIfNeeded)
      preference.removeEventListener('change', pauseIfNeeded)
      player?.pause()
    }
  }, [])

  function toggle() {
    const player = media.current
    if (!player || window.matchMedia(reducedMotion).matches) return
    // Firefox can report paused=false after a failed request; Retry must reload, not pause.
    if (!player.paused && state !== 'error') return player.pause()
    if (!player.hasAttribute('src') || player.error) player.src = film
    void player.play().catch((error: Error) => {
      if (error.name !== 'AbortError' && media.current === player && (player.error || player.paused)) setState('error')
    })
  }

  function syncPlayback({ currentTarget: player }: SyntheticEvent<HTMLVideoElement>) {
    // A retry can queue pause/play events for the old source. Read the current player, not the event name.
    setState(player.error ? 'error' : player.ended ? 'ended' : player.paused ? 'idle' : 'playing')
  }

  return (
    <m.section
      id="sound-postcard"
      aria-labelledby="postcard-heading"
      aria-describedby="postcard-description"
      className={styles.postcard}
      variants={fade}
    >
      <div className={styles.heading}>
        <h2 id="postcard-heading">{heading}</h2>
        <time dateTime="PT12S">{duration}</time>
      </div>
      <div className={styles.art} aria-hidden="true">
        <img src={poster.src} width={poster.width} height={poster.height} loading="lazy" decoding="async" alt="" />
        <video
          ref={media}
          muted
          playsInline
          preload="none"
          onLoadedData={({ currentTarget }) =>
            currentTarget.toggleAttribute('data-picture', currentTarget.videoWidth > 0)
          }
          onPlay={syncPlayback}
          onPlaying={syncPlayback}
          onPause={syncPlayback}
          onEnded={syncPlayback}
          onError={syncPlayback}
        />
      </div>
      <p className={styles.title}>{title}</p>
      <span id="postcard-description" hidden>
        {description}
      </span>
      <button type="button" className={styles.control} onClick={toggle} aria-label={`${action} ${title}`}>
        <PlaybackMark playing={playing} />
      </button>
      <noscript>
        <a href={film} className={styles.control} aria-label={`Watch ${title}`}>
          <PlaybackMark />
        </a>
      </noscript>
      {state === 'error' && (
        <p role="status" className={styles.error}>
          Couldn’t play · <a href={film}>Open film</a>
        </p>
      )}
    </m.section>
  )
}
