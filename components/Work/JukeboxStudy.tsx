import * as m from 'framer-motion/m'
import Image from 'next/image'
import Link from 'next/link'

import type { ProjectType } from '../../lib/projects'
import { pageAnimation } from '../animation'
import { usePageTransitionInitial } from '../animation/MotionProvider'
import ProjectsBackLink from './ProjectsBackLink'
import { projectTheme } from './projectTheme'

import styles from './JukeboxStudy.module.css'

const playerSizes = '(min-width: 650px) 282px, min(80vw, 319px)'

export default function JukeboxStudy({ project }: { project: ProjectType }) {
  const initial = usePageTransitionInitial()
  const [albums, copies, player, queue, credits, rules] = project.desktopImgs
  const [phone] = project.mobileImgs
  const [library, playback, playlist, remote] = project.details

  return (
    <m.article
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
          <a href={project.externalLink}>{project.externalLinkLabel}</a>
          <a href={project.github}>Source on GitHub</a>
        </div>
      </header>
      <a href={albums.src} className={styles.sleeve} aria-label="View the full-size Jukebox album library">
        <Image
          preload
          src={albums}
          sizes="(min-width: 800px) 720px, calc(94vw - 2rem)"
          alt="Fifteen illustrated album covers from a sample library, with Half Light by West Channel and the queue on the right."
        />
      </a>
      <section className={styles.library}>
        <div>
          <h2>{library.title}</h2>
          <p>{library.description}</p>
        </div>
        <a href={copies.src} aria-label="View the full-size Jukebox Copies picker">
          <Image
            src={copies}
            unoptimized
            alt="The Copies picker for Breakwater offers On this device and Home music, the Jellyfin library."
          />
        </a>
      </section>
      <section className={styles.playback}>
        <div>
          <h2>{playback.title}</h2>
          <p>{playback.description}</p>
          <p>
            I’m a big fan of <Link href="/article/wield-the-keyboard">keyboard shortcuts</Link>, so it’s <kbd>/</kbd> to
            search, <kbd>j</kbd> and <kbd>k</kbd> to move through the results, and <kbd>q</kbd> to queue the song.
          </p>
          <p>
            I can shrink the artwork to see more of the queue, tweak the EQ, or flip over to Track details to see who
            wrote the song.
          </p>
        </div>
        <figure className={styles.player}>
          <Image
            src={player}
            sizes={playerSizes}
            alt="Half Light in the compact desktop player with the equalizer on."
          />
          <div className={styles.views} role="group" aria-label="Preview the compact player">
            <label>
              <input type="radio" name="player-view" defaultChecked />
              Up next
            </label>
            <label>
              <input type="radio" name="player-view" />
              Track details
            </label>
            <Image src={queue} sizes={playerSizes} alt="Pink Dust is first in the queue of eight songs." />
            <Image
              src={credits}
              unoptimized
              alt="Half Light was composed by Mara Reid. The album notes list piano, double bass, drums and flugelhorn."
            />
          </div>
        </figure>
      </section>
      <section className={styles.playlist}>
        <div>
          <h2>{playlist.title}</h2>
          <p>{playlist.description}</p>
        </div>
        <a href={rules.src} aria-label="View the full-size smart playlist editor">
          <Image
            src={rules}
            sizes="(min-width: 650px) 420px, calc(100vw - 2rem)"
            alt="The Old favorites smart playlist matches six tracks played at least ten times and last played before January 1, 2026."
          />
        </a>
      </section>
      <section className={styles.remote}>
        <div>
          <h2>{remote.title}</h2>
          <p>{remote.description}</p>
          <p>
            Cell service gets pretty spotty on gravel rides up in the Santa Cruz Mountains. I can save five songs from
            my Mac on my phone for the ride. Anything I stream from Jellyfin still needs a connection.
          </p>
        </div>
        <figure>
          <Image
            src={phone}
            sizes="(min-width: 380px) 232px, 64vw"
            alt="Half Light saved offline on the phone, with the same wave and sun cover as the desktop player."
          />
        </figure>
      </section>
      <footer>
        <p>
          {project.meta[0].value} <span aria-hidden="true">·</span> {project.meta[1].value}
        </p>
        <Link href="/article/virtual-lists-are-beautiful">How I built the virtual list</Link>
      </footer>
    </m.article>
  )
}
