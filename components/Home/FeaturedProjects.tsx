import * as m from 'framer-motion/m'
import Image from 'next/image'
import Link from 'next/link'

import JukeboxLogo from '../../public/logo-jukebox.webp'
import JukeboxIOSLogo from '../../public/logo-jukebox-ios.webp'
import LiftClubLogo from '../../public/logo-liftclub.webp'
import { fade, staggerFade } from '../animation'

import s from './FeaturedProjects.module.css'

const projects = [
  { id: 'cardcapes', name: 'CardCapes', href: 'https://cardcapes.com/', logo: '/logo-cardcapes.svg' },
  { id: 'liftclub', name: 'Lift Club', href: '/work/liftclub', logo: LiftClubLogo },
  { id: 'skillbox', name: 'Skillbox', href: '/work/skillbox' },
  { id: 'jukebox', name: 'Jukebox', href: '/work/jukebox', logo: JukeboxLogo },
  {
    id: 'jukebox-ios',
    name: 'Jukebox iOS',
    href: 'https://github.com/christiananagnostou/jukebox-ios',
    logo: JukeboxIOSLogo,
  },
] as const

function ProjectMark({ project }: { project: (typeof projects)[number] }) {
  return (
    <span className={s.mark} aria-hidden="true">
      {'logo' in project ? (
        <Image alt="" src={project.logo} fill sizes="44px" />
      ) : (
        <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="2" y="6" width="36" height="28" rx="5" />
          <path opacity=".55" d="M3 13h34" />
          <path strokeLinecap="round" d="m10 19 5 4-5 4" />
          <path className={s.cursor} strokeLinecap="round" d="M20 27h7" />
        </svg>
      )}
      {project.id.startsWith('jukebox') && (
        <svg className={s.signal} viewBox="0 0 14 10" fill="none" stroke="currentColor" strokeLinecap="round">
          <path d="M2 8V5m5 3V2m5 6V4" />
        </svg>
      )}
    </span>
  )
}

export default function FeaturedProjects() {
  return (
    <m.nav id="project-layouts" className={s.projects} aria-label="Selected projects" variants={staggerFade}>
      <m.div className={s.header} variants={fade}>
        <h2>Projects</h2>
        <fieldset className={s.picker} aria-label="Preview layout">
          {['Case', 'Dock', 'Index'].map((name) => (
            <label key={name}>
              <input type="radio" name="project-layout" value={name.toLowerCase()} defaultChecked={name === 'Case'} />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
      </m.div>
      <ul className={s.grid}>
        {projects.map((project) => (
          <m.li key={project.id} data-project={project.id} variants={fade}>
            <Link className={s.project} href={project.href} prefetch={false}>
              <ProjectMark project={project} />
              <span className={s.name}>{project.name}</span>
            </Link>
          </m.li>
        ))}
      </ul>
    </m.nav>
  )
}
