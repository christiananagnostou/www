import * as m from 'framer-motion/m'
import Link from 'next/link'

import { staggerFade } from '../animation'
import SocialLinks from '../SocialLinks'
import RightArrow from '../SVG/RightArrow'
import FeaturedProjects from './FeaturedProjects'

import styles from './LinkLedger.module.css'

export default function LinkLedger() {
  return (
    <m.footer className={styles.ledger} id="link-ledger" variants={staggerFade}>
      <FeaturedProjects />
      <m.div className={styles.rail} variants={staggerFade}>
        <Link href="/projects" prefetch={false}>
          All projects <RightArrow />
        </Link>
        <nav aria-label="Social profiles">
          <SocialLinks unboxed />
        </nav>
      </m.div>
    </m.footer>
  )
}
