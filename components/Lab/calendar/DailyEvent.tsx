import type { Dayjs } from 'dayjs'

import X from '../../SVG/X'
import type { DailyEventT } from './DailyCalendar'
import { formatEventTimeRange, hourLength, hoursIntoDay } from './utils'

import styles from './Calendar.module.css'

interface LayoutStyle {
  left: string
  width: string
}

interface Props {
  dailyEvent: DailyEventT
  updateDailyEvent?: (dailyEvent: DailyEventT) => void
  pointerEventToDate?: (e: MouseEvent) => Dayjs
  selected?: boolean
  onSelect?: (id: number | null) => void
  onFocusChange?: (id: number | null) => void
  deleteDailyEvent?: (dailyEvent: DailyEventT) => void
  layoutStyle?: LayoutStyle
}

const getDailyEventBoxStyles = (event: DailyEventT, layoutStyle?: LayoutStyle) => {
  const start = hoursIntoDay(event.start)
  const end = event.end.isAfter(event.start, 'day') ? 24 : hoursIntoDay(event.end)

  return {
    height: hourLength(Math.abs(end - start)),
    top: hourLength(Math.min(start, end)),
    background: event.color,
    ...layoutStyle,
  }
}

const DailyEvent = ({
  dailyEvent,
  updateDailyEvent,
  pointerEventToDate,
  selected = false,
  onSelect,
  onFocusChange,
  deleteDailyEvent,
  layoutStyle,
}: Props) => {
  const range = formatEventTimeRange(dailyEvent.start, dailyEvent.end)
  const onResizeDown = (mouseDownEvent: React.MouseEvent<HTMLDivElement>, position: 'start' | 'end') => {
    mouseDownEvent.stopPropagation()
    document.body.style.cursor = 'ns-resize'

    const onMouseMove = (mouseMoveEvent: MouseEvent) => {
      if (!pointerEventToDate) return

      const resizedDate = pointerEventToDate(mouseMoveEvent)
      const { start, end } = dailyEvent

      if (position === 'start' && resizedDate.valueOf() === end.valueOf()) return
      if (position === 'end' && resizedDate.valueOf() === start.valueOf()) return

      const resizedEvent = {
        ...dailyEvent,
        start: position === 'start' ? resizedDate : start,
        end: position === 'end' ? resizedDate : end,
      }

      if (updateDailyEvent) updateDailyEvent(resizedEvent)
    }

    const onMouseUp = () => {
      document.body.removeEventListener('mousemove', onMouseMove)
      document.body.style.cursor = 'default'
    }

    document.body.addEventListener('mousemove', onMouseMove)
    document.body.addEventListener('mouseup', onMouseUp, { once: true })
  }

  return (
    <div className={styles.dailyEventContainer} style={getDailyEventBoxStyles(dailyEvent, layoutStyle)}>
      <button
        type="button"
        className={styles.eventButton}
        disabled={!onSelect}
        aria-label={range.full}
        aria-pressed={selected}
        onFocus={() => onFocusChange?.(dailyEvent.id)}
        onBlur={() => onFocusChange?.(null)}
        onClick={() => {
          onFocusChange?.(null)
          onSelect?.(selected ? null : dailyEvent.id)
        }}
      >
        <span className={styles.eventTime} aria-hidden="true">
          <span>{range.start}</span>
          <span>{range.remainder}</span>
        </span>
      </button>
      {selected && (
        <>
          <button
            type="button"
            className={styles.deleteButton}
            aria-label="Delete event"
            onClick={() => deleteDailyEvent?.(dailyEvent)}
          >
            <X />
          </button>
          <div
            className={styles.resizeBar}
            style={{ top: 'calc(var(--height) / -2)' }}
            onMouseDown={(e) => onResizeDown(e, 'start')}
          />
          <div
            className={styles.resizeBar}
            style={{ bottom: 'calc(var(--height) / -2)' }}
            onMouseDown={(e) => onResizeDown(e, 'end')}
          />
        </>
      )}
    </div>
  )
}

export default DailyEvent
