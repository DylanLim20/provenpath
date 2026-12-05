import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/layout/Shell'
import { EmptyState, Skeleton, buttonClass } from './components/ui'
import Landing from './pages/Landing'
import Onboarding from './pages/candidate/Onboarding'
import Dashboard from './pages/candidate/Dashboard'
import Library from './pages/candidate/Library'
import Simulation from './pages/candidate/Simulation'
import Results from './pages/candidate/Results'

// Chart-heavy screens load on demand.
const Passport = lazy(() => import('./pages/candidate/Passport'))
const Employer = lazy(() => import('./pages/employer/Dashboard'))
const CandidateDetail = lazy(() => import('./pages/employer/CandidateDetail'))
const Compare = lazy(() => import('./pages/employer/Compare'))
const Generate = lazy(() => import('./pages/employer/Generate'))
const HiringBoard = lazy(() => import('./pages/employer/HiringBoard'))
const Pipeline = lazy(() => import('./pages/employer/Pipeline'))
const Roadmap = lazy(() => import('./pages/candidate/Roadmap'))
const Applications = lazy(() => import('./pages/candidate/Applications'))

function ScrollAndFocus() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])
  return null
}

const NotFound = () => (
  <EmptyState title="That page doesn’t exist" body="The link may be out of date.">
    <Link className={buttonClass()} to="/">Back to home</Link>
  </EmptyState>
)

export default function App() {
  return (
    <HashRouter>
      <ScrollAndFocus />
      <Shell>
        <Suspense fallback={<Skeleton />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/candidate" element={<Dashboard />} />
            <Route path="/candidate/challenges" element={<Library />} />
            <Route path="/candidate/challenge/:id" element={<Simulation />} />
            <Route path="/candidate/results/:id" element={<Results />} />
            <Route path="/candidate/passport" element={<Passport />} />
            <Route path="/candidate/roadmap" element={<Roadmap />} />
            <Route path="/candidate/applications" element={<Applications />} />
            <Route path="/passport/share" element={<Passport shared />} />
            <Route path="/employer" element={<Employer />} />
            <Route path="/employer/candidates/:id" element={<CandidateDetail />} />
            <Route path="/employer/compare" element={<Compare />} />
            <Route path="/employer/generate" element={<Generate />} />
            <Route path="/employer/board" element={<HiringBoard />} />
            <Route path="/employer/pipeline" element={<Pipeline />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Shell>
    </HashRouter>
  )
}
