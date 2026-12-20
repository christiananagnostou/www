import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import * as m from 'framer-motion/m'
import dynamic from 'next/dynamic'
import Head from 'next/head'
import { useEffect, useMemo, useState } from 'react'

import { fade, pageAnimation } from '../components/animation'
import { usePageTransitionInitial } from '../components/animation/MotionProvider'
import DailyCalendar from '../components/Lab/calendar/DailyCalendar'
import Gantt from '../components/Lab/gantt'
import { getSampleItems } from '../components/Lab/gantt/mockProps'
import Speedometer from '../components/Lab/speedometer/Speedometer'
import { Heading } from '../components/Shared/Heading'
import { SITE_ORIGIN } from '../lib/constants'

import styles from '../styles/pages/Lab.module.css'

dayjs.extend(utc)

const Resonance = dynamic(() => import('../components/Lab/resonance'), { ssr: false })

export const getStaticProps = () => ({ props: { initialTime: Date.now() } })

export default function Lab({ initialTime }: { initialTime: number }) {
  const pageTransitionInitial = usePageTransitionInitial()
  // Hydrate the static HTML with its own UTC clock before switching to the visitor's date.
  const [now, setNow] = useState(() => dayjs.utc(initialTime))
  useEffect(() => setNow(dayjs()), [])
  const items = useMemo(() => getSampleItems(now), [now])

  return (
    <>
      <Head>
        <title>Lab</title>
        <link rel="canonical" href={`${SITE_ORIGIN}/lab`} />
        <meta content="Christian Anagnostou's Laboratory" name="description" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
      </Head>

      <m.div
        className={styles.container}
        animate="show"
        exit="exit"
        initial={pageTransitionInitial}
        variants={pageAnimation}
      >
        <Heading variants={fade}>
          <h1>Lab</h1>
          <p>
            My playground for UI experiments — where ideas take shape, break apart, and come together again in
            unexpected ways. My custom-built components are crafted carefully for performance and polish. Some are
            inspired by professional projects, others by in-the-moment curiosity.
          </p>
        </Heading>

        <m.div className={styles.labItems}>
          <m.section id="resonance" className={styles.item} aria-label="Resonance" variants={fade}>
            <div className={styles.dateStyle}>Dec 2026</div>
            <div className={styles.resonance}>
              <Resonance />
              <noscript>Enable JavaScript to play Resonance.</noscript>
            </div>
          </m.section>

          {/* Throttle */}
          <m.div className={styles.item} variants={fade}>
            <div className={styles.dateStyle}>Apr 2025</div>
            <div className={styles.inner}>
              <Speedometer />
            </div>
          </m.div>

          {/* Gantt */}
          <m.div className={styles.item} variants={fade}>
            <div className={styles.dateStyle}>May 2024</div>
            <div className={styles.inner}>
              <Gantt chartTitle="Project Timeline" defaultZoom={25} items={items} today={now} />
            </div>
          </m.div>

          {/* Calendar */}
          <m.div className={styles.item} variants={fade}>
            <div className={styles.dateStyle}>Apr 2024</div>
            <div className={styles.inner}>
              <DailyCalendar now={now} />
            </div>
          </m.div>
        </m.div>
      </m.div>
    </>
  )
}
