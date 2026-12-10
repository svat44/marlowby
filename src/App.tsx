import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import Nav from './components/Nav'
import Footer from './components/Footer'
import RouteAnnouncer from './components/RouteAnnouncer'
import PageErrorBoundary from './components/PageErrorBoundary'
import PointerFx from './components/page/PointerFx'
const Home = lazy(() => import('./routes/Home'))
const Upcoming = lazy(() => import('./routes/Upcoming'))
const PastBoxes = lazy(() => import('./routes/PastBoxes'))
const HowItWorks = lazy(() => import('./routes/HowItWorks'))
const Plans = lazy(() => import('./routes/Plans'))
const Cities = lazy(() => import('./routes/Cities'))
const Partners = lazy(() => import('./routes/Partners'))
const About = lazy(() => import('./routes/About'))
const SignUp = lazy(() => import('./routes/SignUp'))
const Experience = lazy(() => import('./routes/Experience'))
const Credits = lazy(() => import('./routes/Credits'))
const SignIn = lazy(() => import('./routes/SignIn'))
const Dashboard = lazy(() => import('./routes/Dashboard'))
import { AuthProvider } from './lib/auth'

export default function App() {
  const { pathname } = useLocation()
  const appShell = pathname === '/dashboard' // the app has its own sidebar, so no marketing nav or footer
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
      <PointerFx />
      <a className="skip-link" href="#main">Skip to content</a>
      {!appShell && <Nav />}
      <main id="main" tabIndex={-1}>
        {/* CSS fade (.route in global.css), opacity only: a transform here would break the sticky and fixed layers inside the scroll stories */}
        <PageErrorBoundary>
          <Suspense fallback={<div className="route-wait"><p className="visually-hidden" role="status">Loading…</p></div>}>
          <div key={pathname} className="route">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/experience" element={<Experience />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="/boxes" element={<PastBoxes />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/plans" element={<Plans />} />
            <Route path="/cities" element={<Cities />} />
            <Route path="/partners" element={<Partners />} />
            <Route path="/about" element={<About />} />
            <Route path="/subscribe" element={<SignUp />} />
            <Route path="/sign-in" element={<SignIn />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="*" element={<Upcoming title="Page not found" notFound />} />
          </Routes>
          </div>
          </Suspense>
        </PageErrorBoundary>
      </main>
      {!appShell && <Footer />}
      <RouteAnnouncer />
      </AuthProvider>
    </MotionConfig>
  )
}
