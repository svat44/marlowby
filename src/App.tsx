import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import Nav from './components/Nav'
import Footer from './components/Footer'
import PointerFx from './components/page/PointerFx'
import Home from './routes/Home'
import Upcoming from './routes/Upcoming'
import PastBoxes from './routes/PastBoxes'
import HowItWorks from './routes/HowItWorks'
import Plans from './routes/Plans'
import Cities from './routes/Cities'
import Partners from './routes/Partners'
import About from './routes/About'
import SignUp from './routes/SignUp'
import Experience from './routes/Experience'
import Credits from './routes/Credits'

// Keep the existing cinematic story available without loading its 3D engine on every visit.
const Journey = lazy(() => import('./routes/Journey'))

/** Development only: draws the box pictures (see src/dev/BoxStudio.tsx). Left out of the built site. */
const BoxStudio = import.meta.env.DEV ? lazy(() => import('./dev/BoxStudio')) : null
/** Development only: films the 3D story for the homepage video (see scripts/record-story.mjs). */
const StoryRecorder = import.meta.env.DEV ? lazy(() => import('./dev/StoryRecorder')) : null

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <PointerFx />
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/journey" element={<Suspense fallback={<p className="page" role="status">Loading the Journey…</p>}><Journey /></Suspense>} />
          <Route path="/experience" element={<Experience />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="/boxes" element={<PastBoxes />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/cities" element={<Cities />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/about" element={<About />} />
          <Route path="/subscribe" element={<SignUp />} />
          {StoryRecorder && <Route path="/__record-story" element={<Suspense fallback={null}><StoryRecorder /></Suspense>} />}
          {BoxStudio && <Route path="/__box-studio" element={<Suspense fallback={null}><BoxStudio /></Suspense>} />}
          <Route path="*" element={<Upcoming title="Page not found" notFound />} />
        </Routes>
      </main>
      <Footer />
    </MotionConfig>
  )
}
