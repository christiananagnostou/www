import * as m from 'framer-motion/m'
import { useEffect, useRef, useState } from 'react'

import { postcard } from '../../lib/home/postcard'
import wide from '../../public/postcards/arc-wide.webp'
import poster from '../../public/postcards/arc.webp'
import plumeWide from '../../public/postcards/plume-wide.webp'
import plume from '../../public/postcards/plume.webp'
import { fade } from '../animation'

import styles from './Postcard.module.css'
import { connect, type Transport } from './vanguard/transport'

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

export default function Postcard() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const brass = useRef<HTMLAudioElement>(null)
  const transport = useRef<Transport | null>(null)
  const [picture, setPicture] = useState<Playback>('paused')
  const [sound, setSound] = useState<Playback>('paused')

  useEffect(() => {
    const player = connect(canvas.current!, brass.current!, postcard.audio, setPicture, setSound)
    transport.current = player
    return () => {
      player.dispose()
      transport.current = null
    }
  }, [])
  const filmMark = picture === 'playing' ? 'pause' : picture === 'error' ? 'retry' : 'play'
  const volumeMark = sound === 'playing' ? 'speaker' : sound === 'error' ? 'retry' : 'muted'
  return (
    <m.section
      id="sound-postcard"
      aria-label={postcard.label}
      aria-describedby="film-description"
      className={styles.postcard}
      variants={fade}
    >
      <span id="film-description" hidden>
        {postcard.description}
      </span>
      <div className={styles.screen} aria-hidden="true">
        <picture>
          <source media={reducedMotion + ' and (max-width: 768px)'} srcSet={plumeWide.src} />
          <source media={reducedMotion} srcSet={plume.src} />
          <source media="(max-width: 768px)" srcSet={wide.src} />
          <img src={poster.src} width={poster.width} height={poster.height} loading="lazy" decoding="async" alt="" />
        </picture>
        <canvas ref={canvas} />
      </div>
      <audio ref={brass} loop preload="none" />
      <div className={styles.controls}>
        <button
          className={styles.motion}
          type="button"
          onClick={() => transport.current?.toggleMotion()}
          aria-label={
            picture === 'error' ? 'Retry animation' : picture === 'playing' ? 'Pause animation' : 'Play animation'
          }
        >
          <Icon mark={filmMark} />
        </button>
        <button
          type="button"
          onClick={() => transport.current?.toggleSound()}
          aria-label={sound === 'error' ? 'Retry brass audio' : sound === 'playing' ? 'Mute brass' : 'Unmute brass'}
        >
          <Icon mark={volumeMark} />
        </button>
        <noscript>
          <a href={postcard.audio} aria-label="Listen to the brass">
            <Icon mark="speaker" />
          </a>
        </noscript>
      </div>
    </m.section>
  )
}
