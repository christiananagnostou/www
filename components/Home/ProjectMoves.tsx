import Image from 'next/image'

import s from './ProjectMoves.module.css'

export function CardFrame() {
  return (
    <span className={s.card} aria-hidden="true">
      <span className={s.holder}>
        <span className={s.print}>
          <Image src="/img/art/photography/bnw_baseball.jpg" width={64} height={96} alt="" />
        </span>
        <span className={s.frame} />
      </span>
    </span>
  )
}

function SkillFile() {
  return (
    <svg viewBox="0 0 14 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
      <path d="M3 1h5l4 4v10H3zM8 1v4h4M5.5 8h4M5.5 10.5h3" />
    </svg>
  )
}

export function SkillSync() {
  return (
    <span className={s.sync} aria-hidden="true">
      <code className={s.source}>
        <SkillFile />
        create-pr
      </code>
      {['Codex', 'Cursor'].map((agent) => (
        <span key={agent} className={s.destination}>
          <SkillFile />
          {agent}
        </span>
      ))}
    </span>
  )
}
