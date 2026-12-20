import * as m from 'framer-motion/m'
import Image, { type StaticImageData } from 'next/image'
import Link from 'next/link'

import { skillboxMark } from '../../lib/projects/skillboxMark'
import cardcapesLogo from '../../public/logo-cardcapes.svg'
import jukeboxLogo from '../../public/logo-jukebox.png'
import jukeboxIOSLogo from '../../public/logo-jukebox-ios.webp'
import liftClubLogo from '../../public/logo-liftclub.webp'
import { fade, staggerFade } from '../animation'

import styles from './FeaturedProjects.module.css'

function logo(src: StaticImageData, className?: string) {
  return <Image src={src} alt="" width={24} height={24} unoptimized className={className} />
}

const projects = [
  {
    id: 'cardcapes',
    name: 'CardCapes',
    href: '/work/cardcapes',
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
    mark: logo(liftClubLogo),
  },
  {
    id: 'skillbox',
    name: 'Skillbox',
    href: '/work/skillbox',
    purpose: 'Keep skills in sync across coding agents',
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
    purpose: 'Play local music and stream from Jellyfin',
    mark: logo(jukeboxLogo, styles.appIcon),
  },
  {
    id: 'jukebox-ios',
    name: 'Jukebox iOS',
    href: 'https://github.com/christiananagnostou/jukebox-ios',
    purpose: 'A native Jellyfin experience for iPhone and iPad',
    mark: logo(jukeboxIOSLogo, styles.appIcon),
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
        {projects.map(({ id, name, href, purpose, mark }) => (
          <m.li key={id} variants={fade}>
            <Link
              className={styles.project}
              href={href}
              prefetch={false}
              aria-labelledby={`project-${id}`}
              aria-describedby={`about-${id}`}
            >
              <span className={styles.mark} data-peel="project">
                {mark}
              </span>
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
