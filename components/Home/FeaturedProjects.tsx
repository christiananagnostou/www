import * as m from 'framer-motion/m'
import Image, { type ImageProps } from 'next/image'
import Link from 'next/link'
import type { ComponentType } from 'react'

import { featuredColors } from '../../lib/projects/featuredColors'
import JukeboxLogo from '../../public/logo-jukebox.webp'
import JukeboxIOSLogo from '../../public/logo-jukebox-ios.webp'
import LiftClubLogo from '../../public/logo-liftclub.webp'
import { fade, staggerFade } from '../animation'
import { projectTheme } from '../Work/projectTheme'

import s from './FeaturedProjects.module.css'
import { CardFrame, SkillSync } from './ProjectMoves'

type FeaturedProject = {
  id: keyof typeof featuredColors
  name: string
  href: string
  logo?: ImageProps['src']
  purpose: string
  Demo?: ComponentType
}

const projects: readonly FeaturedProject[] = [
  {
    id: 'cardcapes',
    name: 'CardCapes',
    href: 'https://cardcapes.com/',
    logo: '/logo-cardcapes.svg',
    purpose: 'Try a frame on your trading card.',
    Demo: CardFrame,
  },
  {
    id: 'skillbox',
    name: 'Skillbox',
    href: '/work/skillbox',
    purpose: 'Sync a skill across coding agents.',
    Demo: SkillSync,
  },
  {
    id: 'liftclub',
    name: 'Lift Club',
    href: '/work/liftclub',
    logo: LiftClubLogo,
    purpose: 'Log your sets and reps.',
  },
  {
    id: 'jukebox',
    name: 'Jukebox',
    href: '/work/jukebox',
    logo: JukeboxLogo,
    purpose: 'Play your local music library.',
  },
  {
    id: 'jukebox-ios',
    name: 'Jukebox iOS',
    href: 'https://github.com/christiananagnostou/jukebox-ios',
    logo: JukeboxIOSLogo,
    purpose: 'Stream your Jellyfin library.',
  },
]

function ProjectMark({ logo }: Pick<FeaturedProject, 'logo'>) {
  return (
    <span className={s.mark} aria-hidden="true">
      {logo ? (
        <Image alt="" src={logo} fill sizes="1.75rem" />
      ) : (
        <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="2" y="6" width="36" height="28" rx="5" />
          <path opacity=".55" d="M3 13h34" />
          <path strokeLinecap="round" d="m10 19 5 4-5 4M20 27h7" />
        </svg>
      )}
    </span>
  )
}

export default function FeaturedProjects() {
  return (
    <m.nav id="project-layouts" className={s.projects} aria-label="Selected projects" variants={staggerFade}>
      <m.header className={s.header} variants={fade}>
        <h2>
          <Link href="/projects" prefetch={false}>
            Projects
          </Link>
        </h2>
      </m.header>
      <ul className={s.list}>
        {projects.map(({ id, name, href, logo, purpose, Demo }) => (
          <m.li
            key={id}
            className={Demo ? s.study : undefined}
            data-project={id}
            style={projectTheme(featuredColors[id])}
            variants={fade}
          >
            <Link
              className={s.project}
              href={href}
              prefetch={false}
              aria-labelledby={`project-${id}`}
              aria-describedby={`about-${id}`}
            >
              <ProjectMark logo={logo} />
              <span className={s.label}>
                <span id={`project-${id}`}>{name}</span>
                <span id={`about-${id}`} className={s.purpose}>
                  {purpose}
                </span>
              </span>
              {Demo && <Demo />}
            </Link>
          </m.li>
        ))}
      </ul>
    </m.nav>
  )
}
