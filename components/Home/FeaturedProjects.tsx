import * as m from 'framer-motion/m'
import Image, { type ImageProps } from 'next/image'
import Link from 'next/link'

import { featuredColors } from '../../lib/projects/featuredColors'
import JukeboxLogo from '../../public/logo-jukebox.webp'
import JukeboxIOSLogo from '../../public/logo-jukebox-ios.webp'
import LiftClubLogo from '../../public/logo-liftclub.webp'
import { fade, staggerFade } from '../animation'
import RightArrow from '../SVG/RightArrow'
import { projectTheme } from '../Work/projectTheme'

import s from './FeaturedProjects.module.css'

const platforms = ['Web', 'CLI', 'Desktop', 'iOS'] as const
type Platform = (typeof platforms)[number]
type FeaturedProject = {
  id: keyof typeof featuredColors
  name: string
  href: string
  logo?: ImageProps['src']
  purpose: string
  platform: Platform
  remote?: Platform
}

const projects: readonly FeaturedProject[] = [
  {
    id: 'cardcapes',
    name: 'CardCapes',
    href: 'https://cardcapes.com/',
    logo: '/logo-cardcapes.svg',
    purpose: 'Card frame preview',
    platform: 'Web',
  },
  {
    id: 'liftclub',
    name: 'Lift Club',
    href: '/work/liftclub',
    logo: LiftClubLogo,
    purpose: 'Workout log',
    platform: 'Web',
  },
  { id: 'skillbox', name: 'Skillbox', href: '/work/skillbox', purpose: 'Agent skill sync', platform: 'CLI' },
  {
    id: 'jukebox',
    name: 'Jukebox',
    href: '/work/jukebox',
    logo: JukeboxLogo,
    purpose: 'Music + web remote',
    platform: 'Desktop',
    remote: 'Web',
  },
  {
    id: 'jukebox-ios',
    name: 'Jukebox iOS',
    href: 'https://github.com/christiananagnostou/jukebox-ios',
    logo: JukeboxIOSLogo,
    purpose: 'Jellyfin streaming',
    platform: 'iOS',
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

// The grid headings and the cable sockets use the same four column centers.
const portCenter = (platform: Platform) => ((platforms.indexOf(platform) + 0.5) * 100) / platforms.length
const rails = platforms.map((platform) => `M${portCenter(platform)} 0v48`).join('')

function PatchCable({ platform, remote }: Pick<FeaturedProject, 'platform' | 'remote'>) {
  const x = portCenter(platform)
  const trace = `M0 24H4C${4 + x / 3} 24 ${x * 0.66} 12 ${x} 12`
  const branch = remote ? portCenter(remote) : undefined
  return (
    <svg className={s.wire} aria-hidden="true" fill="none" stroke="currentColor">
      {/* Stretch the wiring with the layout, not the round sockets. */}
      <svg width="100%" height="100%" viewBox="0 0 100 48" preserveAspectRatio="none">
        <path className={s.rails} d={rails} />
        <path d={trace} data-cable-to={platform} />
        <path className={s.pulse} d={trace} pathLength="1" />
        {branch !== undefined && (
          <path
            className={s.remote}
            data-cable-to={remote}
            d={`M4 24C${4 + branch / 3} 24 ${branch * 0.66} 36 ${branch} 36`}
          />
        )}
      </svg>
      <circle cx={`${x}%`} cy="25%" r="3.5" data-socket={platform} />
      <circle className={s.contact} cx={`${x}%`} cy="25%" r="1.5" />
      {branch !== undefined && <circle cx={`${branch}%`} cy="75%" r="3" data-socket={remote} />}
    </svg>
  )
}

export default function FeaturedProjects() {
  return (
    <m.nav id="project-layouts" className={s.projects} aria-label="Selected projects" variants={staggerFade}>
      <m.header className={s.header} variants={fade}>
        <h2>Projects</h2>
        <span className={s.axis} aria-hidden="true">
          Runs on
        </span>
        <div className={s.ports} aria-hidden="true">
          {platforms.map((platform) => (
            <span key={platform}>{platform}</span>
          ))}
        </div>
      </m.header>
      <ul className={s.list}>
        {projects.map(({ id, name, href, logo, purpose, platform, remote }) => (
          <m.li key={id} data-project={id} style={projectTheme(featuredColors[id])} variants={fade}>
            <Link
              className={s.project}
              href={href}
              prefetch={false}
              aria-labelledby={`project-${id}`}
              aria-describedby={`about-${id}`}
            >
              <span className={s.identity}>
                <ProjectMark logo={logo} />
                <span className={s.label}>
                  <span id={`project-${id}`}>{name}</span>
                  <span id={`about-${id}`} className={s.purpose}>
                    {purpose}{' '}
                    <span className={s.platformText}>
                      Platform: {platform === 'CLI' ? 'Command line' : platform}
                      {remote && ` · ${remote} remote`}
                    </span>
                  </span>
                </span>
              </span>
              <PatchCable platform={platform} remote={remote} />
            </Link>
          </m.li>
        ))}
      </ul>
      <m.div className={s.directory} variants={fade}>
        <Link href="/projects" prefetch={false}>
          All projects <RightArrow />
        </Link>
      </m.div>
    </m.nav>
  )
}
