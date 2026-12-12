import type { CSSProperties } from 'react'
import * as m from 'framer-motion/m'
import { type MotionValue, useSpring, useTransform } from 'framer-motion'
import { Fragment, memo, useMemo } from 'react'

import styles from './Speedometer.module.css'

interface DialProps {
  speed: MotionValue<number>
  maxSpeed: number
}

const atAngle = (angle: number) => ({ '--angle': `${angle}deg` }) as CSSProperties

const Dial: React.FC<DialProps> = ({ speed, maxSpeed }) => {
  const startAngle = -135
  const endAngle = 135
  const angleRange = endAngle - startAngle
  const needleTarget = useTransform(speed, [0, maxSpeed], [startAngle, endAngle], { clamp: true })
  const needleAngle = useSpring(needleTarget, { stiffness: 170, damping: 26 })

  // Ticks + labels every 10 mph, minor ticks every 1 mph
  const ticks = useMemo(() => {
    const res: Array<{ angle: number; major: boolean; med: boolean; label?: string }> = []
    for (let mph = 0; mph <= maxSpeed; mph += 1) {
      const fraction = mph / maxSpeed
      const angle = startAngle + fraction * angleRange
      const major = mph % 20 === 0
      const med = mph % 10 === 0
      res.push({ angle, major, med, label: major ? String(Math.round(mph)) : undefined })
    }
    return res
  }, [maxSpeed])

  // Redline – from ~80% to 100% of scale
  const redStart = startAngle + 0.8181 * angleRange
  const redEnd = startAngle + 1.0 * angleRange

  return (
    <div className={styles.dialShell}>
      <div
        style={{ '--red-start': `${redStart}deg`, '--red-end': `${redEnd}deg` } as CSSProperties}
        className={styles.redlineArc}
      />

      {ticks.map(({ angle, major, med, label }, i) => {
        const style = atAngle(angle)
        return (
          <Fragment key={`tick-${i}`}>
            <div
              style={style}
              data-medium={(med && !major) || undefined}
              data-major={major || undefined}
              className={styles.tick}
            />
            {label ? (
              <span className={styles.label} style={style}>
                {label}
              </span>
            ) : null}
          </Fragment>
        )
      })}

      {ticks
        .filter((t) => t.major)
        .map(({ angle }, i) => (
          <div className={styles.marker} key={`m${i}`} style={atAngle(angle)} />
        ))}

      <m.div className={styles.needle} style={{ rotate: needleAngle }} />
    </div>
  )
}

export default memo(Dial)
