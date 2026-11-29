import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import { useCallback, useEffect, useRef, useState } from 'react'

import DailyEvent from './DailyEvent'
import {
  addMinutes,
  computeLayoutStyles,
  formatEventTimeRange,
  formatTime,
  getRandomColor,
  hourLength,
  hoursIntoDay,
} from './utils'

import styles from './Calendar.module.css'

dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(advancedFormat)

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const HOURS = Array.from({ length: 24 }, (_, i) => i)

const TOUCH_HOLD_DELAY = 500
const BAR_INTERVAL_MINS = 15

const createEventItem = (date: Dayjs) => ({
  start: date,
  end: addMinutes(date, BAR_INTERVAL_MINS),
  color: getRandomColor(),
  title: '',
  id: dayjs().valueOf(),
})

export type DailyEventT = ReturnType<typeof createEventItem>

const DailyCalendar = ({ now }: { now: Dayjs }) => {
  const isTouchActiveRef = useRef(false)
  const eventListRef = useRef<HTMLDivElement>(null)
  const firstHour = useRef<HTMLDivElement>(null)

  const [dailyEvents, setDailyEvents] = useState<DailyEventT[]>([])
  const [newEvent, setNewEvent] = useState<DailyEventT | null>(null)
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null)
  const [focusedEventId, setFocusedEventId] = useState<number | null>(null)
  const inspectedEvent = dailyEvents.find(({ id }) => id === (focusedEventId ?? selectedEventId))

  const clearInspection = () => {
    setSelectedEventId(null)
    setFocusedEventId(null)
  }

  const updateDailyEvent = useCallback((dailyEvent: DailyEventT) => {
    setDailyEvents((prev) => prev.map((evt) => (evt.id === dailyEvent.id ? dailyEvent : evt)))
  }, [])

  const addDailyEvent = useCallback((dailyEvent: DailyEventT) => {
    setDailyEvents((prev) => [...prev, dailyEvent])
  }, [])

  const deleteDailyEvent = useCallback((dailyEvent: DailyEventT) => {
    setDailyEvents((prev) => prev.filter((evt) => evt.id !== dailyEvent.id))
  }, [])

  const pointerEventToDate = (e: MouseEvent | TouchEvent): Dayjs => {
    const row = firstHour.current?.getBoundingClientRect()
    if (!row?.height) return now.startOf('day')
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    const minutes = ((clientY - row.top) / row.height) * 60
    const slot = Math.floor(Math.max(0, Math.min(minutes, HOURS.length * 60 - 1)) / BAR_INTERVAL_MINS)
    return now.startOf('day').minute(slot * BAR_INTERVAL_MINS)
  }

  const startDragCreation = (
    event: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
    moveEventType: 'mousemove' | 'touchmove',
    endEventType: 'mouseup' | 'touchend'
  ) => {
    const date = pointerEventToDate(event.nativeEvent)
    const eventItem = createEventItem(date)
    setNewEvent(eventItem)

    const initialDate = eventItem.start

    const onMove = (e: MouseEvent | TouchEvent) => {
      e.preventDefault()
      const newDate = pointerEventToDate(e)
      if (Math.abs(newDate.valueOf() - initialDate.valueOf()) === 0) return
      // If dragging upwards, swap start and end so that start is always earlier
      eventItem.start = dayjs(Math.min(initialDate.valueOf(), newDate.valueOf()))
      eventItem.end = dayjs(Math.max(initialDate.valueOf(), newDate.valueOf()))
      setNewEvent({ ...eventItem })
    }

    const onEnd = () => {
      document.body.removeEventListener(moveEventType, onMove)
      document.body.removeEventListener(endEventType, onEnd)

      if (Math.abs(eventItem.end.valueOf() - eventItem.start.valueOf()) === 0) return
      addDailyEvent(eventItem)
      setNewEvent(null)

      // Unlock scrolling after touch event creation
      if (endEventType === 'touchend') {
        document.body.style.overflow = ''
        isTouchActiveRef.current = false
      }
    }
    document.body.addEventListener(moveEventType, onMove, { passive: false })
    document.body.addEventListener(endEventType, onEnd, { once: true })
  }

  const onListMouseDown = (mouseDownEvent: React.MouseEvent<HTMLDivElement>) => {
    if (isTouchActiveRef.current) return // Prevent desktop events if a touch event is active
    if (!(mouseDownEvent.nativeEvent.target as HTMLElement).hasAttribute('data-list-events')) return

    mouseDownEvent.nativeEvent.preventDefault()
    clearInspection()
    startDragCreation(mouseDownEvent, 'mousemove', 'mouseup')
  }

  const onListTouchStart = (touchStartEvent: React.TouchEvent<HTMLDivElement>) => {
    if (!(touchStartEvent.nativeEvent.target as HTMLElement).hasAttribute('data-list-events')) return

    touchStartEvent.nativeEvent.preventDefault() // Lock scrolling on the event list
    clearInspection()
    isTouchActiveRef.current = true

    // Start a hold timer
    const touchHoldTimer = setTimeout(() => {
      document.body.style.overflow = 'hidden' // Lock scrolling on the page
      startDragCreation(touchStartEvent, 'touchmove', 'touchend')
    }, TOUCH_HOLD_DELAY)

    // If touch ends before the hold timer, cancel the event creation
    const onTouchEndEarly = () => {
      clearTimeout(touchHoldTimer)
      isTouchActiveRef.current = false
      document.body.removeEventListener('touchmove', onTouchEndEarly)
      document.body.removeEventListener('touchend', onTouchEndEarly)
    }
    document.body.addEventListener('touchmove', onTouchEndEarly)
    document.body.addEventListener('touchend', onTouchEndEarly)
  }

  useEffect(() => {
    const list = eventListRef.current
    if (!now.isUTC() && list && firstHour.current) {
      list.scrollTop = hoursIntoDay(now) * firstHour.current.getBoundingClientRect().height - list.clientHeight / 2
    }
  }, [now])

  // Compute layout for all events (include newEvent if active)
  const allEvents = [...dailyEvents, ...(newEvent ? [newEvent] : [])]
  const layoutMapping = computeLayoutStyles(allEvents)

  return (
    <div className={styles.calendar}>
      <div className={styles.stickyHeader}>
        <span className={styles.timezone}>{now.isUTC() ? 'UTC' : now.format('z')}</span>
        <div className={styles.dateWrap}>
          <div className={styles.currentDay}>{WEEKDAYS[now.day()].substring(0, 3)}</div>
          <div className={styles.currentDate}>{now.date()}</div>
        </div>
        {inspectedEvent && (
          <span className={styles.eventDetail}>
            {formatEventTimeRange(inspectedEvent.start, inspectedEvent.end).full}
          </span>
        )}
      </div>

      <div
        className={styles.hourListWrap}
        ref={eventListRef}
        onMouseDown={onListMouseDown}
        onTouchStart={onListTouchStart}
      >
        <div className={styles.eventWrap}>
          {/* Existing Events */}
          {dailyEvents.map((dailyEvent) => (
            <DailyEvent
              key={dailyEvent.id}
              dailyEvent={dailyEvent}
              deleteDailyEvent={deleteDailyEvent}
              layoutStyle={layoutMapping[dailyEvent.id]}
              pointerEventToDate={pointerEventToDate}
              selected={selectedEventId === dailyEvent.id}
              onSelect={setSelectedEventId}
              onFocusChange={setFocusedEventId}
              updateDailyEvent={updateDailyEvent}
            />
          ))}

          {/* New Event */}
          {newEvent ? <DailyEvent dailyEvent={newEvent} layoutStyle={layoutMapping[newEvent.id]} /> : null}
        </div>

        {/* Current Time */}
        <div
          className={styles.currentTimeBar}
          id="CurrentTime"
          style={{ top: hourLength(hoursIntoDay(now.isUTC() ? now : dayjs())) }}
        />

        {/* Hours */}
        <div>
          {HOURS.map((hour) => (
            <div
              className={styles.hourBar}
              key={hour}
              ref={hour === 0 ? firstHour : undefined}
              data-hour={hour}
              data-list-events
            >
              <span className={styles.hourBarTime} data-list-events>
                {formatTime(hour)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default DailyCalendar
