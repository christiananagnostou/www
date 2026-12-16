import * as m from 'framer-motion/m'

import { staggerFade } from '../animation'
import SocialLinks from '../SocialLinks'

import styles from './HomeSocials.module.css'

export default function HomeSocials() {
  return (
    <m.nav id="link-ledger" className={styles.socials} aria-label="Social profiles" variants={staggerFade}>
      <SocialLinks unboxed />
    </m.nav>
  )
}
