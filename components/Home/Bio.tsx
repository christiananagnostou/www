import * as m from 'framer-motion/m'
import Link from 'next/link'

import { fade, staggerFade } from '../animation'
import { useHasHydrated } from '../animation/MotionProvider'
import Giants from '../SVG/Giants'
import Signature from './Signature'

import styles from './Bio.module.css'

function Bio() {
  const ready = useHasHydrated()
  return (
    <m.section className={`${styles.description} max-w-screen`} variants={staggerFade}>
      <Signature />

      <m.p variants={fade}>
        I’m a lead software engineer at{' '}
        <a href="https://vuoriclothing.com/" rel="noreferrer" target="_blank">
          Vuori
        </a>
        . This is where I share{' '}
        <Link href="/projects" prefetch={false}>
          what I’m building
        </Link>
        , some of my{' '}
        <Link href="/art" prefetch={false}>
          photography
        </Link>
        , and the occasional{' '}
        <Link href="/articles" prefetch={false}>
          article
        </Link>{' '}
        about software.
      </m.p>

      <m.p variants={fade}>
        I’m also a huge{' '}
        <m.button
          type="button"
          disabled={!ready}
          aria-label="SF Giants: play with a baseball"
          className={styles.giants}
          data-peel="giants"
          animate="rest"
          initial="rest"
          whileHover="hover"
          whileFocus="hover"
        >
          <span className={styles.slot}>
            <m.span variants={textSlotVariants}>SF</m.span>
            <m.span className={styles.svgSlot} aria-hidden="true" variants={svgSlotVariants}>
              <Giants />
            </m.span>
          </span>{' '}
          Giants
        </m.button>{' '}
        fan and I collect baseball cards. If baseball’s your thing too,{' '}
        <Link href="/contact" prefetch={false}>
          hit&nbsp;me&nbsp;up
        </Link>{' '}
        and maybe we can catch a game together.
      </m.p>
    </m.section>
  )
}

export default Bio

const spring = { type: 'spring', stiffness: 300, damping: 20 } as const

const textSlotVariants = {
  rest: { y: 0, opacity: 1, transition: spring },
  hover: { y: '-100%', opacity: 0, transition: spring },
}

const svgSlotVariants = {
  rest: { y: '100%', opacity: 0, transition: spring },
  hover: { y: 0, opacity: 1, transition: spring },
}
