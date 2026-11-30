import * as m from 'framer-motion/m'
import { useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'

import { postcard } from '../../lib/home/postcard'
import portrait from '../../public/postcards/aussie.webp'
import poster from '../../public/postcards/horn-arc.webp'
import { fade } from '../animation'

import styles from './Postcard.module.css'

const reducedMotion = '(prefers-reduced-motion: reduce)'
type Playback = 'paused' | 'playing' | 'error'
type Mark = 'play' | 'pause' | 'retry' | 'speaker' | 'muted'

function Icon({ mark }: { mark: Mark }) {
  const speaker = mark === 'speaker' || mark === 'muted'
  return (
    <span className={styles.face}>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {speaker && <path d="M3 9h4l5-4v14l-5-4H3z" />}
        {mark === 'speaker' && <path d="M15.5 8.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6" />}
        {mark === 'muted' && <path d="m16 9.5 5 5m0-5-5 5" />}
        {mark === 'play' && <path d="m8 5 11 7-11 7z" />}
        {mark === 'pause' && <path d="M8.5 5.5v13m7-13v13" strokeWidth="2.4" />}
        {mark === 'retry' && <path d="M20 5.5v5h-5M20 10a8 8 0 1 0-.6 6" />}
      </svg>
    </span>
  )
}

function start(player: HTMLMediaElement, src: string, update: (s: Playback) => void) {
  if (!player.hasAttribute('src') || player.error) player.src = src
  void player.play().catch((error: Error) => {
    if (error.name !== 'AbortError' && player.isConnected) update(error.name === 'NotAllowedError' ? 'paused' : 'error')
  })
}

function playback({ currentTarget }: SyntheticEvent<HTMLMediaElement>): Playback {
  return currentTarget.error ? 'error' : currentTarget.paused ? 'paused' : 'playing'
}

export default function Postcard() {
  const section = useRef<HTMLElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  const brass = useRef<HTMLAudioElement>(null)
  const manuallyPaused = useRef(false)
  const [picture, setPicture] = useState<Playback>('paused')
  const [sound, setSound] = useState<Playback>('paused')

  useEffect(() => {
    const video = film.current!,
      audio = brass.current!,
      region = section.current!
    const preference = window.matchMedia(reducedMotion)
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    let visible = false
    const stop = () => {
      video.pause()
      audio.pause()
    }
    const sync = () => {
      if (!visible || document.hidden) return stop()
      if (!preference.matches && !connection?.saveData && !manuallyPaused.current && !video.error) {
        start(video, postcard.film, setPicture)
      }
    }
    const changeMotion = () => {
      stop()
      sync()
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting && entry.intersectionRatio >= 0.15
              sync()
            },
            { threshold: 0.15 }
          )
    observer?.observe(region)
    document.addEventListener('visibilitychange', sync)
    preference.addEventListener('change', changeMotion)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      preference.removeEventListener('change', changeMotion)
      stop()
    }
  }, [])

  function toggleFilm() {
    const video = film.current!
    manuallyPaused.current = !video.paused && picture !== 'error'
    if (manuallyPaused.current) {
      video.pause()
      brass.current?.pause()
    } else start(video, postcard.film, setPicture)
  }

  function alignSound() {
    const video = film.current!,
      audio = brass.current!
    if (video.paused || !Number.isFinite(audio.duration) || !audio.duration) return
    const time = video.currentTime % audio.duration
    if (Math.abs(audio.currentTime - time) > 0.1) audio.currentTime = time
  }

  function toggleSound() {
    const video = film.current!,
      audio = brass.current!
    if (!audio.paused && sound !== 'error') return audio.pause()
    if (!window.matchMedia(reducedMotion).matches) {
      manuallyPaused.current = false
      if (video.paused || video.error) start(video, postcard.film, setPicture)
      alignSound()
    }
    start(audio, postcard.audio, setSound)
  }

  const filmState = (e: SyntheticEvent<HTMLVideoElement>) => setPicture(playback(e))
  const soundState = (e: SyntheticEvent<HTMLAudioElement>) => setSound(playback(e))
  const filmMark = picture === 'playing' ? 'pause' : picture === 'error' ? 'retry' : 'play'
  const volumeMark = sound === 'playing' ? 'speaker' : sound === 'error' ? 'retry' : 'muted'
  return (
    <m.section
      id="sound-postcard"
      ref={section}
      aria-label={postcard.label}
      aria-describedby="film-description"
      className={styles.postcard}
      variants={fade}
    >
      <span id="film-description" hidden>
        {postcard.description} {postcard.credit}
      </span>
      <div className={styles.screen} aria-hidden="true">
        <picture>
          <source media={reducedMotion} srcSet={portrait.src} />
          <img src={poster.src} width={poster.width} height={poster.height} loading="lazy" decoding="async" alt="" />
        </picture>
        <video
          ref={film}
          muted
          loop
          playsInline
          preload="none"
          onPlay={filmState}
          onPause={filmState}
          onLoadedData={(e) => e.currentTarget.setAttribute('data-ready', '')}
          onError={(e) => {
            e.currentTarget.removeAttribute('data-ready')
            brass.current?.pause()
            filmState(e)
          }}
          onSeeked={() => {
            if (!brass.current?.paused) alignSound()
          }}
        />
      </div>
      <audio
        ref={brass}
        loop
        preload="none"
        onLoadedMetadata={alignSound}
        onPlay={soundState}
        onPause={soundState}
        onError={soundState}
      />
      <div className={styles.controls}>
        <button
          className={styles.motion}
          type="button"
          onClick={toggleFilm}
          aria-label={picture === 'error' ? 'Retry film' : picture === 'playing' ? 'Pause film' : 'Play film'}
        >
          <Icon mark={filmMark} />
        </button>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={sound === 'error' ? 'Retry brass audio' : sound === 'playing' ? 'Mute brass' : 'Unmute brass'}
        >
          <Icon mark={volumeMark} />
        </button>
        <noscript>
          <a href={postcard.film} className={styles.motion} aria-label="Watch the horn arc film">
            <Icon mark="play" />
          </a>
          <a href={postcard.audio} aria-label="Listen to the brass">
            <Icon mark="speaker" />
          </a>
        </noscript>
      </div>
    </m.section>
  )
}
