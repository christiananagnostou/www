import type { Dayjs } from 'dayjs'

import { getDayDiff } from '../utils'

import styles from './TodayCursor.module.css'

interface Props {
  dateWidth: number
  itemsDateRange: { firstDate: Dayjs; lastDate: Dayjs }
  today: Dayjs
}

const TodayCursor = ({ dateWidth, itemsDateRange, today }: Props) => {
  const { firstDate } = itemsDateRange
  const offsetDaysStart = getDayDiff(firstDate, today)
  const barWidth = 2
  return (
    <div
      style={{ left: offsetDaysStart * dateWidth + dateWidth / 2 - barWidth / 2, width: barWidth }}
      className={styles.todayCursor}
    />
  )
}

export default TodayCursor
