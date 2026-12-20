import * as m from 'framer-motion/m'
import { useEffect, useRef } from 'react'

import { staggerFade } from '../../animation'
import { useHasHydrated } from '../../animation/MotionProvider'
import { mountToss } from './toss'

import styles from './PeelAndToss.module.css'

export default function PeelAndToss() {
  const court = useRef<HTMLElement>(null)
  const ready = useHasHydrated()

  useEffect(() => {
    if (court.current) return mountToss(court.current)
  }, [])

  return (
    <m.section
      id="peel-and-toss"
      aria-label="Peel and Toss"
      className={styles.court}
      variants={staggerFade}
      ref={court}
    >
      <svg className={styles.guide} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M28 63Q43 9 61 17"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="0.1 10"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className={styles.basket} aria-hidden="true" />
      <button
        type="button"
        className={styles.ball}
        data-peel="paper"
        disabled={!ready}
        aria-label="Toss paper ball"
        aria-describedby="toss-help"
      />
      <span className={styles.hidden} id="toss-help">
        Flick toward the basket or hold and release for a stronger toss. Enter or Space tosses without timing. You can
        also drag a project logo from its link.
      </span>
      <span className={styles.throw} aria-hidden="true" />
      <output className={styles.score} aria-live="polite" />
    </m.section>
  )
}
