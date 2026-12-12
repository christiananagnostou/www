import dayjs from 'dayjs'

import type { ScheduleGame } from '../../../lib/mlb/types'
import { getTeamAbbreviation } from '../../../lib/mlb/utils'

import s from './Scoreboard.module.css'

interface GameRibbonProps {
  games: ScheduleGame[]
  selectedGamePk: number
  onGameSelect: (id: number) => void
}

export default function GameRibbon({ games, selectedGamePk, onGameSelect }: GameRibbonProps) {
  return (
    <nav aria-label="Games" className={s.ribbon}>
      {games.map(({ teams: { away, home }, gamePk, gameDate, status }) => (
        <button
          key={gamePk}
          type="button"
          aria-pressed={selectedGamePk === gamePk}
          onClick={() => onGameSelect(gamePk)}
        >
          <time dateTime={gameDate}>{dayjs(gameDate).format('MMM D')}</time>
          <strong>
            {getTeamAbbreviation(away.team.id, away.team.name)}{' '}
            {away.score == null || home.score == null ? 'at' : away.score + '–' + home.score}{' '}
            {getTeamAbbreviation(home.team.id, home.team.name)}
          </strong>
          <span data-live={status.abstractGameState === 'Live'}>
            {status.abstractGameState === 'Preview' ? dayjs(gameDate).format('h:mm A') : status.abstractGameState}
          </span>
        </button>
      ))}
    </nav>
  )
}
