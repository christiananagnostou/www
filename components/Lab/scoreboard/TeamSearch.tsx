import { useState } from 'react'

import type { TeamInfo } from '../../../lib/mlb/types'
import { resolveTeamId } from '../../../lib/mlb/utils'

import s from './Scoreboard.module.css'

type Props = { teams: TeamInfo[]; current: TeamInfo; liveTeamIds: Set<number>; onSelect: (team: number) => void }

export default function TeamSearch({ teams, current, liveTeamIds, onSelect }: Props) {
  const [query, setQuery] = useState(current.name)
  const [invalid, setInvalid] = useState(false)
  const sorted = teams.toSorted(
    (a, b) => Number(liveTeamIds.has(b.id)) - Number(liveTeamIds.has(a.id)) || a.name.localeCompare(b.name)
  )
  function select(id: number) {
    const team = teams.find((t) => t.id === id)
    if (!team) return
    setQuery(team.name)
    setInvalid(false)
    onSelect(id)
  }
  return (
    <form
      role="search"
      className={s.search}
      onSubmit={(event) => {
        event.preventDefault()
        const id = resolveTeamId(query, teams)
        if (id) select(id)
        else setInvalid(true)
      }}
    >
      <input
        type="search"
        aria-label="Search MLB teams"
        aria-invalid={invalid}
        value={query}
        list="mlb-team-options"
        autoComplete="off"
        placeholder="Name, city or team code"
        onFocus={(event) => event.target.select()}
        onKeyDown={(event) => {
          // WebKit can consume Enter for the datalist instead of submitting an exact team code.
          if (
            event.key === 'Enter' &&
            !event.nativeEvent.isComposing &&
            teams.some((team) => team.teamCode.toUpperCase() === query.trim().toUpperCase())
          ) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }}
        onChange={(event) => {
          const next = event.target.value
          setQuery(next)
          setInvalid(false)
          const team = teams.find((t) => t.name === next)
          if (team) select(team.id)
        }}
      />
      <datalist id="mlb-team-options">
        {sorted.map((team) => (
          <option key={team.id} value={team.name}>
            {team.teamCode}
            {liveTeamIds.has(team.id) ? ' · Live' : ''}
          </option>
        ))}
      </datalist>
      <button type="submit">Show games</button>
      {invalid && <p role="alert">No team found. Try a city, name or team code.</p>}
    </form>
  )
}
