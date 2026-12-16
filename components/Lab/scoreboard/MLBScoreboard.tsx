import { useEffect, useState } from 'react'

import { fetchLiveSchedule, fetchSchedule, fetchTeams } from '../../../lib/mlb/api'
import type { ScheduleGame, TeamInfo } from '../../../lib/mlb/types'
import { partitionSchedule } from '../../../lib/mlb/utils'
import GameCard from './GameCard'
import GameRibbon from './GameRibbon'
import TeamSearch from './TeamSearch'
import s from './Scoreboard.module.css'

export default function MLBScoreboard() {
  const [teams, setTeams] = useState<TeamInfo[]>([])
  const [teamId, setTeamId] = useState(137)
  const [liveIds, setLiveIds] = useState(new Set<number>())
  const [retry, setRetry] = useState(0)
  const [error, setError] = useState(false)
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    setError(false)
    fetchTeams()
      .then((data) => {
        if (active) {
          setTeams(data)
          setError(!data.length)
        }
      })
      .catch(() => {
        if (active) setError(true)
      })
    fetchLiveSchedule({ signal: controller.signal })
      .then((games) => {
        if (active)
          setLiveIds(
            new Set(
              games
                .filter((g) => g.status.abstractGameState === 'Live')
                .flatMap((g) => [g.teams.home.team.id, g.teams.away.team.id])
            )
          )
      })
      .catch(() => {
        /* Live hints are optional. */
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [retry])
  const team = teams.find((t) => t.id === teamId) ?? teams[0]
  return (
    <div className={s.scoreboard}>
      <h2>MLB scoreboard</h2>
      {team ? (
        <>
          <TeamSearch teams={teams} current={team} liveTeamIds={liveIds} onSelect={setTeamId} />
          <Schedule key={team.id} team={team} />
        </>
      ) : error ? (
        <p role="status">
          Teams unavailable. <button onClick={() => setRetry((n) => n + 1)}>Try again</button>
        </p>
      ) : (
        <p role="status">Loading teams…</p>
      )}
    </div>
  )
}

function Schedule({ team }: { team: TeamInfo }) {
  const [games, setGames] = useState<ScheduleGame[] | null>(null)
  const [selected, setSelected] = useState<number>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [archive, setArchive] = useState(false)
  const now = new Date()
  const year = now.getUTCFullYear() - (now.getUTCMonth() < 9 ? 1 : 0)

  useEffect(() => {
    let request: AbortController | undefined
    let timer: ReturnType<typeof setTimeout>
    const refresh = async () => {
      if (document.hidden && !archive) return
      request?.abort()
      request = new AbortController()
      const { signal } = request
      try {
        const referenceDate = archive ? new Date(Date.UTC(year, 8, 17)) : undefined
        const data = await fetchSchedule(team.id, { referenceDate, signal })
        if (signal.aborted || (document.hidden && !archive)) return
        setGames(data)
        setFailed(false)
        if (
          !archive &&
          data.some(
            (game) =>
              game.status.abstractGameState === 'Live' ||
              (game.status.abstractGameState === 'Preview' && Date.parse(game.gameDate) - Date.now() < 3_600_000)
          )
        ) {
          timer = setTimeout(refresh, 60_000)
        }
      } catch {
        if (!signal.aborted) setFailed(true)
      }
    }
    const resume = () => {
      request?.abort()
      clearTimeout(timer)
      if (!document.hidden) void refresh()
    }
    if (!archive) document.addEventListener('visibilitychange', resume)
    void refresh()
    return () => {
      request?.abort()
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [team.id, retry, archive, year])

  const { liveGame, pastGames, upcomingGames } = partitionSchedule(games ?? [])
  const visible = [...pastGames, ...(liveGame ? [liveGame] : []), ...upcomingGames]
  const current = visible.find((game) => game.gamePk === selected) ?? liveGame ?? upcomingGames[0] ?? pastGames.at(-1)
  function toggleArchive() {
    setSelected(undefined)
    setGames(null)
    setFailed(false)
    setArchive(!archive)
  }
  return (
    <>
      {archive && <button onClick={toggleArchive}>September {year} · Back to today</button>}
      {failed && (
        <p role="status">
          {current ? 'Could not update. Showing the last score.' : 'Schedule unavailable.'}{' '}
          <button
            onClick={() => {
              setFailed(false)
              setRetry((n) => n + 1)
            }}
          >
            Try again
          </button>
        </p>
      )}
      {current ? (
        <>
          <GameRibbon games={visible} selectedGamePk={current.gamePk} onGameSelect={setSelected} />
          <GameCard game={current} />
        </>
      ) : (
        !failed &&
        (games === null ? (
          <p role="status">Loading games…</p>
        ) : (
          <div className={s.empty}>
            <p role="status">
              No games for {team.name} {archive ? 'in this September window' : 'this week'}.
            </p>
            {!archive && <button onClick={toggleArchive}>See games from September {year}</button>}
          </div>
        ))
      )}
    </>
  )
}
