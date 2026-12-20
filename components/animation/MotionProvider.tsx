import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import { createContext, useContext, useEffect, useState } from 'react'

const HydrationContext = createContext(false)

interface Props {
  children: React.ReactNode
}

export const useHasHydrated = () => useContext(HydrationContext)
export const usePageTransitionInitial = (): false | 'hidden' => (useHasHydrated() ? 'hidden' : false)

const MotionProvider = ({ children }: Props) => {
  const [hasHydrated, setHasHydrated] = useState(false)

  useEffect(() => setHasHydrated(true), [])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <HydrationContext value={hasHydrated}>{children}</HydrationContext>
      </MotionConfig>
    </LazyMotion>
  )
}

export default MotionProvider
