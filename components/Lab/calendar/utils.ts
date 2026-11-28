import type { Dayjs } from 'dayjs'

import type { DailyEventT } from './DailyCalendar'

export const hoursIntoDay = (date: Dayjs) => date.hour() + date.minute() / 60
export const hourLength = (hours: number) => `calc(var(--hour-bar-height) * ${hours})`

const clock = (date: Dayjs) => date.format(date.minute() ? 'h:mm' : 'h')

export function formatEventTimeRange(a: Dayjs, b: Dayjs) {
  const [from, to] = a.isAfter(b) ? [b, a] : [a, b]
  const start = clock(from)
  const period = from.format('A')
  const endPeriod = to.format('A')
  const end = `${clock(to)} ${endPeriod}`

  return {
    start,
    remainder: `${period === endPeriod ? '' : ' ' + period}–${end}`,
    full: `${start} ${period} – ${end}`,
  }
}

export function getRandomColor(max = 150, min = 50) {
  const random = (): number => {
    const r = Math.floor(Math.random() * 256)
    return r > max || r < min ? random() : r
  }

  return `rgb(${random()},${random()},${random()})`
}

export function formatTime(hours: number) {
  if (hours === 0) return ''

  const suffix = hours >= 12 ? ' PM' : ' AM'
  hours = hours > 12 ? hours - 12 : hours

  return hours + suffix
}

export function addMinutes(date: Dayjs, minutes: number) {
  return date.add(minutes, 'minute')
}

// Computes a layout mapping so that overlapping events are split into columns.
// This implementation first groups events into clusters where events overlap directly,
// then assigns columns within each cluster using a greedy algorithm.
export const computeLayoutStyles = (events: DailyEventT[]) => {
  const sorted = events.toSorted((a, b) => a.start.valueOf() - b.start.valueOf())

  // Group events into clusters (only events that directly overlap belong to the same cluster)
  const clusters: DailyEventT[][] = []
  for (const event of sorted) {
    let added = false
    for (const cluster of clusters) {
      // Check if the event overlaps with at least one event in the cluster
      if (cluster.some((e) => e.start.isBefore(event.end) && e.end.isAfter(event.start))) {
        cluster.push(event)
        added = true
        break
      }
    }
    if (!added) {
      clusters.push([event])
    }
  }

  const layoutMapping: { [id: number]: { col: number; total: number; left: string; width: string } } = {}

  // For each cluster, assign columns using a greedy algorithm.
  clusters.forEach((cluster) => {
    // Sort events in the cluster by start time.
    const clusterSorted = cluster.toSorted((a, b) => a.start.valueOf() - b.start.valueOf())
    const columns: number[] = [] // will hold the latest end time for each column
    for (const event of clusterSorted) {
      let placed = false
      for (let i = 0; i < columns.length; i++) {
        if (columns[i] <= event.start.valueOf()) {
          columns[i] = event.end.valueOf()
          layoutMapping[event.id] = { col: i, total: 0, left: '', width: '' }
          placed = true
          break
        }
      }
      if (!placed) {
        columns.push(event.end.valueOf())
        layoutMapping[event.id] = { col: columns.length - 1, total: 0, left: '', width: '' }
      }
    }
    const total = columns.length
    for (const event of clusterSorted) {
      const { col } = layoutMapping[event.id]
      layoutMapping[event.id].total = total
      layoutMapping[event.id].left = `${(col / total) * 100}%`
      layoutMapping[event.id].width = `${100 / total}%`
    }
  })

  return layoutMapping
}
