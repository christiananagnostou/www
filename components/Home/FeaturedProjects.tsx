import * as m from 'framer-motion/m'
import Link from 'next/link'

import { fade, staggerFade } from '../animation'

import styles from './FeaturedProjects.module.css'

const projects = [
  { id: 'cardcapes', name: 'CardCapes', href: 'https://cardcapes.com/', purpose: 'Try a frame on your trading card.' },
  { id: 'liftclub', name: 'Lift Club', href: '/work/liftclub', purpose: 'Log your sets and reps.' },
  { id: 'skillbox', name: 'Skillbox', href: '/work/skillbox', purpose: 'Sync a skill across coding agents.' },
  { id: 'jukebox', name: 'Jukebox', href: '/work/jukebox', purpose: 'Play your local music library.' },
  {
    id: 'jukebox-ios',
    name: 'Jukebox iOS',
    href: 'https://github.com/christiananagnostou/jukebox-ios',
    purpose: 'Stream your Jellyfin library.',
  },
]

export default function FeaturedProjects() {
  return (
    <m.nav id="project-layouts" className={styles.projects} aria-label="Selected projects" variants={staggerFade}>
      <m.h2 variants={fade}>
        <Link href="/projects" prefetch={false}>
          Projects
        </Link>
      </m.h2>
      <ul className={styles.list}>
        {projects.map(({ id, name, href, purpose }) => (
          <m.li key={id} variants={fade}>
            <Link
              className={styles.project}
              href={href}
              prefetch={false}
              aria-labelledby={`project-${id}`}
              aria-describedby={`about-${id}`}
            >
              <span id={`project-${id}`}>{name}</span>
              <span id={`about-${id}`} className={styles.purpose}>
                {purpose}
              </span>
            </Link>
          </m.li>
        ))}
      </ul>
    </m.nav>
  )
}
