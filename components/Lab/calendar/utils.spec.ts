import dayjs from 'dayjs'
import { expect, it } from 'vitest'

import { formatEventTimeRange } from './utils'

it.each([
  ['10:15', '10:30', '10:15–10:30 AM', '10:15 AM – 10:30 AM'],
  ['14:00', '15:15', '2–3:15 PM', '2 PM – 3:15 PM'],
  ['11:45', '12:00', '11:45 AM–12 PM', '11:45 AM – 12 PM'],
  ['10:30', '10:15', '10:15–10:30 AM', '10:15 AM – 10:30 AM'],
])('formats %s to %s in chronological order', (from, to, compact, full) => {
  const range = formatEventTimeRange(dayjs('2025-01-01T' + from), dayjs('2025-01-01T' + to))
  expect(range.start + range.remainder).toBe(compact)
  expect(range.full).toBe(full)
})

it('keeps both periods when the last slot ends at midnight', () => {
  const range = formatEventTimeRange(dayjs('2025-01-01T23:45'), dayjs('2025-01-02T00:00'))
  expect(range).toEqual({ start: '11:45', remainder: ' PM–12 AM', full: '11:45 PM – 12 AM' })
})
