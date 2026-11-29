import * as m from 'framer-motion/m'
import { useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'

import { soundPostcard } from '../../lib/home/soundPostcard'
import poster from '../../public/postcards/marble-to-redwoods.webp'
import { fade } from '../animation'

import styles from './SoundPostcard.module.css'

const { asset, title, description, duration } = soundPostcard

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

export default function SoundPostcard() {
  const media = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'idle' | 'playing' | 'ended' | 'error'>('idle')
  const playing = state === 'playing'
  const action = playing ? 'Pause' : state === 'ended' ? 'Replay' : state === 'error' ? 'Retry' : 'Play'

  useEffect(() => {
    const player = media.current
    const pauseWhenHidden = () => {
      if (document.hidden) player?.pause()
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenHidden)
      player?.pause()
    }
  }, [])

  function toggle() {
    const player = media.current
    if (!player) return
    // Firefox can report paused=false after a failed request; Retry must reload, not pause.
    if (!player.paused && state !== 'error') return player.pause()
    if (!player.hasAttribute('src') || player.ended || player.error) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const src = `${asset}.${still ? 'm4a' : 'mp4'}`
      if (player.getAttribute('src') !== src || player.error) player.src = src
    }
    void player.play().catch((error: Error) => {
      if (error.name !== 'AbortError' && media.current === player && (player.error || player.paused)) setState('error')
    })
  }

  function syncPlayback({ currentTarget: player }: SyntheticEvent<HTMLVideoElement>) {
    // A retry can queue pause/play events for the old source. Read the current player, not the event name.
    setState(player.error ? 'error' : player.ended ? 'ended' : player.paused ? 'idle' : 'playing')
  }

  return (
    <m.section id="sound-postcard" aria-labelledby="postcard-heading" className={styles.postcard} variants={fade}>
      <div className={styles.heading}>
        <h2 id="postcard-heading">Sound postcard</h2>
        <time dateTime="PT12S">{duration}</time>
      </div>
      <div className={styles.art} aria-hidden="true">
        <img src={poster.src} width={poster.width} height={poster.height} loading="lazy" decoding="async" alt="" />
        <video
          ref={media}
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
      <button
        type="button"
        className={styles.control}
        onClick={toggle}
        aria-label={`${action} ${title}`}
        aria-describedby="postcard-description"
      >
        <PlaybackMark playing={playing} />
      </button>
      <noscript>
        <a
          href={`${asset}.m4a`}
          className={styles.control}
          aria-label={`Listen to ${title}`}
          aria-describedby="postcard-description"
        >
          <PlaybackMark />
        </a>
      </noscript>
      {state === 'error' && (
        <p role="status" className={styles.error}>
          Couldn’t play · <a href={`${asset}.m4a`}>Open audio</a>
        </p>
      )}
    </m.section>
  )
}
