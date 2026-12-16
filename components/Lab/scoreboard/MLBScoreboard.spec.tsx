// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fetchSchedule, fetchTeams } from '../../../lib/mlb/api'
import type { ScheduleGame, TeamInfo } from '../../../lib/mlb/types'

import MLBScoreboard from './MLBScoreboard'

vi.mock('../../../lib/mlb/api', () => ({
  fetchLiveSchedule: vi.fn().mockResolvedValue([]),
  fetchSchedule: vi.fn().mockResolvedValue([]),
  fetchTeams: vi.fn().mockResolvedValue([]),
}))

const teams: TeamInfo[] = [
  { id: 133, name: 'Athletics', teamCode: 'ATH' },
  { id: 137, name: 'San Francisco Giants', teamCode: 'SF' },
]

const games: ScheduleGame[] = [
  {
    gamePk: 1,
    gameDate: '2026-06-25T19:00:00Z',
    status: { abstractGameState: 'Final', detailedState: 'Final' },
    teams: {
      away: { score: 2, team: { id: 133, name: 'Athletics' } },
      home: { score: 4, team: { id: 137, name: 'San Francisco Giants' } },
    },
  },
  {
    gamePk: 2,
    gameDate: '2026-06-26T19:00:00Z',
    status: { abstractGameState: 'Live', detailedState: 'In Progress' },
    teams: {
      away: { score: 1, team: { id: 137, name: 'San Francisco Giants' } },
      home: { score: 0, team: { id: 133, name: 'Athletics' } },
    },
  },
]

afterEach(cleanup)

describe('MLBScoreboard', () => {
  it('keeps a ribbon game selected when another game is live', async () => {
    vi.mocked(fetchTeams).mockResolvedValue(teams)
    vi.mocked(fetchSchedule).mockResolvedValue(games)
    render(<MLBScoreboard />)

    const ribbon = await screen.findByRole('navigation', { name: 'Games' })
    const gameButtons = within(ribbon).getAllByRole('button')

    expect(gameButtons[1].getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(gameButtons[0])

    await waitFor(() => expect(gameButtons[0].getAttribute('aria-pressed')).toBe('true'))
    expect(gameButtons[1].getAttribute('aria-pressed')).toBe('false')
  })
})

it('finds a club by abbreviation and ignores an invalid search', async () => {
  vi.mocked(fetchTeams).mockResolvedValue(teams)
  vi.mocked(fetchSchedule).mockResolvedValue([])
  render(<MLBScoreboard />)
  const input = await screen.findByLabelText('Search MLB teams')
  fireEvent.change(input, { target: { value: 'missing' } })
  fireEvent.submit(screen.getByRole('search'))
  expect(screen.getByRole('alert').textContent).toContain('No team')
  fireEvent.change(input, { target: { value: 'ATH' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(await screen.findByText(/No games for Athletics/)).toBeTruthy()
  expect(vi.mocked(fetchSchedule).mock.lastCall?.[0]).toBe(133)
})

it('offers a historical week in the offseason and recovers from a failed schedule', async () => {
  vi.mocked(fetchTeams).mockResolvedValue(teams)
  vi.mocked(fetchSchedule)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce([])
    .mockResolvedValue(games.slice(0, 1))
  render(<MLBScoreboard />)
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
  fireEvent.click(await screen.findByRole('button', { name: /See games from September/ }))
  expect(await screen.findByRole('navigation', { name: 'Games' })).toBeTruthy()
  expect(vi.mocked(fetchSchedule).mock.lastCall?.[1]?.referenceDate?.getUTCMonth()).toBe(8)
})
