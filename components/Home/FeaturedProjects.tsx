import * as m from 'framer-motion/m'
import Image from 'next/image'
import Link from 'next/link'

import { skillboxMark } from '../../lib/projects/skillboxMark'
import cardcapesLogo from '../../public/logo-cardcapes.svg'
import jukeboxLogo from '../../public/logo-jukebox.webp'
import jukeboxIOSLogo from '../../public/logo-jukebox-ios.webp'
import liftClubLogo from '../../public/logo-liftclub.webp'
import { fade, staggerFade } from '../animation'

import styles from './FeaturedProjects.module.css'

const projects = [
  {
    id: 'cardcapes',
    name: 'CardCapes',
    href: 'https://cardcapes.com/',
    purpose: 'I’m making molded frames for trading cards',
    mark: (
      <svg viewBox="0 0 174 236" fill="currentColor" aria-hidden="true" focusable="false" className={styles.cardcapes}>
        <use href={`${cardcapesLogo.src}#mark`} />
      </svg>
    ),
  },
  {
    id: 'liftclub',
    name: 'Lift Club',
    href: '/work/liftclub',
    purpose: 'Track your lifts and follow friends’ workouts',
    logo: liftClubLogo,
  },
  {
    id: 'skillbox',
    name: 'Skillbox',
    href: '/work/skillbox',
    purpose: 'Install and update skills for coding agents',
    mark: (
      <svg
        viewBox="32 30 32 32"
        fill="none"
        stroke={skillboxMark.color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d={skillboxMark.path} />
      </svg>
    ),
  },
  {
    id: 'jukebox',
    name: 'Jukebox',
    href: '/work/jukebox',
    purpose: 'Play your local music library',
    logo: jukeboxLogo,
  },
  {
    id: 'jukebox-ios',
    name: 'Jukebox iOS',
    href: 'https://github.com/christiananagnostou/jukebox-ios',
    purpose: 'Stream your Jellyfin library',
    logo: jukeboxIOSLogo,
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
        {projects.map(({ id, name, href, purpose, logo, mark }) => (
          <m.li key={id} variants={fade}>
            <Link
              className={styles.project}
              href={href}
              prefetch={false}
              aria-labelledby={`project-${id}`}
              aria-describedby={`about-${id}`}
            >
              {mark ?? (
                <Image
                  src={logo}
                  alt=""
                  width={24}
                  height={24}
                  unoptimized
                  className={id === 'jukebox-ios' ? styles.iosIcon : undefined}
                />
              )}
              <span id={`project-${id}`} className={styles.name}>
                {name}
              </span>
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
