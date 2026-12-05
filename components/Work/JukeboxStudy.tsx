import * as m from 'framer-motion/m'
import Image from 'next/image'

import type { ProjectType } from '../../lib/projects'
import { pageAnimation } from '../animation'
import { usePageTransitionInitial } from '../animation/MotionProvider'
import ProjectsBackLink from './ProjectsBackLink'
import { projectTheme } from './projectTheme'

import styles from './JukeboxStudy.module.css'

const controls = [
  ['/', 'Search'],
  ['j / k', 'Move selection'],
  ['Enter', 'Play selection'],
  ['q', 'Queue track'],
] as const

export default function JukeboxStudy({ project }: { project: ProjectType }) {
  const initial = usePageTransitionInitial()
  const [albums, copies] = project.desktopImgs
  const [phone] = project.mobileImgs
  const [library, keyboard, remote] = project.details
  return (
    <m.main
      className={styles.page}
      style={projectTheme(project.themeColor)}
      initial={initial}
      animate="show"
      exit="exit"
      variants={pageAnimation}
    >
      <ProjectsBackLink />
      <header>
        <h1>{project.title}</h1>
        <p>{project.summary}</p>
        <div className={styles.actions}>
          <a href={project.externalLink}>{project.externalLinkLabel} ↗</a>
          <a href={project.github}>Source on GitHub</a>
        </div>
      </header>
      <figure className={styles.sleeve}>
        <a href={albums.src} aria-label="View the full-size Jukebox album library">
          <Image
            priority
            src={albums}
            sizes="(min-width: 800px) 724px, calc(94vw - 2rem)"
            alt="Local and Jellyfin albums in one grid. Breakwater has a Copies button, and Half Light is in the playback sidebar."
          />
        </a>
      </figure>
      <section className={styles.copies}>
        <div>
          <h2>{library.title}</h2>
          <p>{library.description}</p>
        </div>
        <a href={copies.src} aria-label="View the full-size Jukebox Copies picker">
          <Image
            src={copies}
            sizes="(min-width: 800px) 420px, (min-width: 650px) 51vw, calc(100vw - 4rem)"
            alt="Copies of Breakwater in Jukebox: On this device and Home music, the Jellyfin library."
          />
        </a>
      </section>
      <section className={styles.note}>
        <h2>{keyboard.title}</h2>
        <div>
          <p>{keyboard.description}</p>
          <dl className={styles.keys}>
            {controls.map(([key, action]) => (
              <div key={key}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className={styles.remote}>
        <div>
          <h2>{remote.title}</h2>
          <p>{remote.description}</p>
        </div>
        <figure>
          <Image
            src={phone}
            sizes="(min-width: 380px) 232px, 64vw"
            alt="The phone player shows “Saved offline” above the sleeve for Half Light by West Channel."
          />
        </figure>
      </section>
      <footer>
        {project.meta[0].value} <span aria-hidden="true">·</span> {project.meta[1].value}
      </footer>
    </m.main>
  )
}
