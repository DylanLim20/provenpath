import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Check, Palette, FileBadge, FlaskConical, GraduationCap, Inbox, KanbanSquare, LayoutDashboard, Library, Map as MapIcon, Play, RotateCcw, Scale, Sparkles, UserRound, Users } from 'lucide-react'
import { Button, Dialog, buttonClass, cx } from '../ui'
import { useToast } from '../ui/Toast'
import { actions, useStore } from '../../store/store'
import { aiStatus, type AiStatus } from '../../services/ai'
import { THEMES, applyTheme, getTheme } from '../../theme'

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2 rounded-lg text-lg font-extrabold">
    <span className="grid size-8 place-content-center rounded-lg bg-primary text-on-primary"><Check size={18} strokeWidth={3} aria-hidden /></span>
    SkillProof
  </Link>
)

const NAV = {
  candidate: [
    { to: '/candidate', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/candidate/challenges', label: 'Challenges', icon: Library },
    { to: '/candidate/roadmap', label: 'Roadmap', icon: MapIcon },
    { to: '/candidate/passport', label: 'Skill passport', icon: FileBadge },
    { to: '/candidate/applications', label: 'Applications', icon: Inbox },
  ],
  employer: [
    { to: '/employer', label: 'Candidates', icon: Users },
    { to: '/employer/board', label: 'Hiring board', icon: KanbanSquare },
    { to: '/employer/pipeline', label: 'Pipeline', icon: GraduationCap },
    { to: '/employer/compare', label: 'Compare', icon: Scale },
    { to: '/employer/generate', label: 'Create challenge', icon: Sparkles },
  ],
}

export function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const { demoMode, compare } = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const [ai, setAi] = useState<AiStatus>({ live: false })
  const [theme, setTheme] = useState(getTheme)
  const nextTheme = THEMES[(THEMES.findIndex((t) => t.id === theme) + 1) % THEMES.length]
  const switchTheme = () => { applyTheme(nextTheme.id); setTheme(nextTheme.id) }
  useEffect(() => { void aiStatus().then(setAi) }, [])

  const portal = pathname.startsWith('/employer') ? 'employer' : pathname.startsWith('/candidate') ? 'candidate' : null
  const startDemo = () => {
    actions.startDemo()
    toast('Demo loaded with sample data')
    navigate('/candidate')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>

      <div className="no-print border-b border-line bg-lavender">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-primary-hover">
            <FlaskConical size={14} aria-hidden />
            {demoMode ? 'Demo walkthrough: sample data' : 'Hackathon prototype: synthetic data'}
            <span className="font-normal text-muted">· {ai.live ? `Live AI: ${ai.provider}` : 'Demo scoring mode (no live AI)'}</span>
          </p>
          <div className="flex gap-1">
            <button onClick={switchTheme} aria-label={`Theme: ${THEMES.find((t) => t.id === theme)?.label}. Switch to ${nextTheme.label}`} className="flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-primary-hover hover:bg-surface"><Palette size={12} aria-hidden /> {THEMES.find((t) => t.id === theme)?.label}</button>
            <button onClick={startDemo} className="flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-primary-hover hover:bg-surface"><Play size={12} aria-hidden /> Start 90-second demo</button>
            <button onClick={() => setConfirmReset(true)} className="flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-primary-hover hover:bg-surface"><RotateCcw size={12} aria-hidden /> Reset demo</button>
          </div>
        </div>
      </div>

      <header className="no-print z-30 md:sticky md:top-0 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Logo />
          {portal ? (
            <nav aria-label={`${portal} portal`} className="order-3 flex w-full flex-wrap gap-1 md:order-none md:w-auto">
              {NAV[portal].map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === `/${portal}`}
                  className={({ isActive }) => cx('flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold whitespace-nowrap sm:gap-2 sm:px-3', isActive ? 'bg-lavender text-primary-hover' : 'text-muted hover:bg-canvas hover:text-ink')}>
                  <n.icon size={16} className="hidden sm:block" aria-hidden /> {n.label}
                  {n.label === 'Compare' && compare.length > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-on-primary">{compare.length}</span>}
                </NavLink>
              ))}
            </nav>
          ) : (
            <nav aria-label="Site" className="order-3 flex w-full gap-4 overflow-x-auto text-sm font-semibold text-muted md:order-none md:w-auto">
              {[['how', 'How it works'], ['passport', 'Skill passport'], ['who', 'Who it’s for']].map(([id, label]) => (
                <button key={id} className="rounded whitespace-nowrap hover:text-ink" onClick={() => {
                  if (pathname !== '/') navigate('/')
                  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 50)
                }}>{label}</button>
              ))}
            </nav>
          )}
          <div role="group" aria-label="Switch portal" className="flex rounded-xl border border-line bg-canvas p-1">
            {([['candidate', 'Candidate', UserRound], ['employer', 'Employer', Building2]] as const).map(([key, label, Icon]) => (
              <Link key={key} to={`/${key}`} aria-current={portal === key ? 'true' : undefined}
                className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold', portal === key ? 'bg-surface text-primary-hover shadow-sm' : 'text-muted hover:text-ink')}>
                <Icon size={14} aria-hidden /> {label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <motion.main id="main" tabIndex={-1} key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none">
        {children}
      </motion.main>

      <footer className="no-print border-t border-line px-4 py-6 text-center text-xs text-muted">
        SkillProof is a hackathon prototype. Assessments are simulated and are not professional certifications. Hiring decisions remain with people.
      </footer>

      <Dialog open={confirmReset} title="Reset the demo?" onClose={() => setConfirmReset(false)}>
        <p className="mb-5 text-sm text-muted">This clears the profile, answers, results, shortlist and generated challenges saved in this browser. It cannot be undone.</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>Keep my data</Button>
          <button className={buttonClass('danger')} onClick={() => { actions.reset(); setConfirmReset(false); toast('Demo reset'); navigate('/') }}>Reset everything</button>
        </div>
      </Dialog>
    </div>
  )
}
