import dayjs from 'dayjs'
import type { CSSProperties } from 'react'

import type { ScheduleGame } from '../../../lib/mlb/types'
import { getTeamAbbreviation, getTeamColor } from '../../../lib/mlb/utils'

import s from './Scoreboard.module.css'

const count = (value: number | undefined, noun: string) => `${value ?? 0} ${noun}${value === 1 ? '' : 's'}`

const sides = ['away', 'home'] as const

export default function GameCard({ game }: { game: ScheduleGame }) {
  const line = game.linescore
  const live = game.status.abstractGameState === 'Live'
  const innings = Math.max(9, line?.scheduledInnings ?? 0, line?.innings?.length ?? 0)
  const frame =
    live && line?.currentInning
      ? [line.inningState, line.currentInningOrdinal ?? line.currentInning].join(' ')
      : game.status.detailedState
  return (
    <article className={s.card} aria-label="Game summary">
      <header className={s.status}>
        <time dateTime={game.gameDate}>{dayjs(game.gameDate).format('MMM D, YYYY · h:mm A')}</time>
        <strong data-live={live} aria-live="polite">
          {frame}
        </strong>
      </header>
      <div className={s.match}>
        {sides.map((side) => {
          const { team, score, leagueRecord } = game.teams[side]
          const runs = line?.teams?.[side]?.runs ?? score
          return (
            <div className={s.team} key={side} style={{ '--club': getTeamColor(team.id) } as CSSProperties}>
              <div>
                {team.name}
                {leagueRecord && (
                  <small>
                    {leagueRecord.wins}–{leagueRecord.losses}
                  </small>
                )}
              </div>
              <strong key={runs} aria-label={team.name + ' score: ' + (runs ?? 'not started')}>
                {runs ?? '—'}
              </strong>
            </div>
          )
        })}
      </div>
      {live && line && (
        <div className={s.situation}>
          <svg
            width="38"
            height="34"
            viewBox="0 0 40 34"
            role="img"
            aria-label={
              'Occupied bases: ' +
              ((['first', 'second', 'third'] as const).filter((base) => line.offense?.[base]).join(', ') || 'none')
            }
          >
            {(['third', 'second', 'first'] as const).map((base, i) => (
              <path
                key={base}
                d="M0-6 6 0 0 6-6 0Z"
                transform={`translate(${8 + i * 12} ${i === 1 ? 7 : 19})`}
                stroke="currentColor"
                fill={line.offense?.[base] ? 'currentColor' : 'none'}
              />
            ))}
            <path d="M16 27h8v3l-4 3-4-3Z" fill="currentColor" />
          </svg>
          <span>
            {count(line.balls, 'ball')} · {count(line.strikes, 'strike')} · {count(line.outs, 'out')}
          </span>
          {line.offense?.batter && <span>At bat: {line.offense.batter.fullName}</span>}
          {line.defense?.pitcher && <span>Pitching: {line.defense.pitcher.fullName}</span>}
        </div>
      )}
      {!!line?.innings?.length && (
        <div className={s.scores} tabIndex={0} role="region" aria-label="Innings">
          <table aria-label="Line score">
            <thead>
              <tr>
                <th scope="col">Team</th>
                {Array.from({ length: innings }, (_, i) => (
                  <th scope="col" key={i}>
                    {i + 1}
                  </th>
                ))}
                <th scope="col">R</th>
                <th scope="col">H</th>
                <th scope="col">E</th>
              </tr>
            </thead>
            <tbody>
              {sides.map((side) => {
                const { team } = game.teams[side]
                const totals = line.teams?.[side]
                return (
                  <tr key={side}>
                    <th scope="row">{getTeamAbbreviation(team.id, team.name)}</th>
                    {Array.from({ length: innings }, (_, i) => (
                      <td key={i}>{line.innings[i]?.[side]?.runs ?? '–'}</td>
                    ))}
                    <td>{totals?.runs ?? '–'}</td>
                    <td>{totals?.hits ?? '–'}</td>
                    <td>{totals?.errors ?? '–'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </article>
  )
}
