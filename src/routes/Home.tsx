import { Suspense, lazy } from 'react'
import { useReducedMotion } from 'motion/react'
import Journey from './Journey'
import Steps from '../components/Steps'
import Closing from '../components/Closing'

/** The about panels as a plain page section, for visitors who have asked for less motion. */
const AboutStatic = lazy(() => import('../components/journey/AboutTour').then((m) => ({ default: m.AboutStatic })))

export default function Home() {
  const reduced = useReducedMotion()
  // The story handles reduced motion itself, by opening straight on the sample boxes; the about tour then follows as still panels.
  return (
    <>
      <Journey />
      {reduced && (
        <Suspense fallback={null}>
          <AboutStatic />
        </Suspense>
      )}
      <Steps />
      <Closing />
    </>
  )
}
