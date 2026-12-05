import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Info, Sprout, XCircle } from 'lucide-react'
import { CriteriaList } from '../../components/passport/CriteriaList'
import { Badge, BandBadge, Card, EmptyState, ScoreRing, buttonClass, cx } from '../../components/ui'
import { learningTips, recommend } from '../../domain/insights'
import { allChallenges, useStore } from '../../store/store'
import { formatDate } from './Dashboard'

export default function Results() {
  const { id } = useParams()
  const state = useStore()
  const attempt = state.attempts.find((a) => a.id === id)
  if (!attempt)
    return <EmptyState title="No result here" body="This assessment isn’t saved in this browser."><Link className={buttonClass()} to="/candidate">Go to dashboard</Link></EmptyState>

  const { evaluation: ev, responses } = attempt
  const challenge = allChallenges(state).find((c) => c.id === attempt.challengeId)
  const next = recommend(allChallenges(state), state.attempts, state.profile)
  const tips = learningTips(state.attempts)

  return (
    <div className="space-y-4">
      <Card className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <ScoreRing score={ev.overall} label="Overall assessment score" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-success">Assessment complete</p>
          <h1 className="text-2xl font-extrabold">{ev.overall >= 80 ? 'Strong work. Your evidence stands out.' : ev.overall >= 60 ? 'Good work. You demonstrated real skills.' : 'A solid start. Here’s what to build on.'}</h1>
          <p className="mt-1 text-muted">{attempt.challengeTitle} · {attempt.difficulty} · {formatDate(attempt.submittedAt)}{attempt.sample ? ' · preloaded sample' : ''}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start"><BandBadge score={ev.overall} /><Badge>{ev.mode === 'live' ? 'Written answers assessed by AI' : 'Demo scoring mode'}</Badge></div>
        </div>
        <Link to="/candidate/passport" className={buttonClass('primary', 'lg')}>View skill passport <ArrowRight size={18} aria-hidden /></Link>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-bold"><CheckCircle2 size={18} className="text-success" aria-hidden /> What you demonstrated</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm">{ev.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
        </Card>
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-bold"><Sprout size={18} className="text-primary" aria-hidden /> What to improve next</h2>
          {ev.improvements.length ? <ul className="list-disc space-y-2 pl-5 text-sm">{ev.improvements.map((s) => <li key={s}>{s}</li>)}</ul> : <p className="text-sm">Nothing major. Try a harder scenario to stretch yourself.</p>}
        </Card>
      </div>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Skill breakdown</h2>
        <ul className="mb-6 grid gap-3 sm:grid-cols-4">
          {ev.skills.map((s) => <li key={s.name} className="rounded-xl bg-canvas p-3"><p className="text-sm font-semibold">{s.name}</p><p className="text-2xl font-extrabold">{s.score}</p><BandBadge score={s.score} /></li>)}
        </ul>
        <h2 className="mb-4 text-lg font-bold">Rubric and supporting evidence</h2>
        <CriteriaList criteria={ev.criteria} />
      </Card>

      {challenge && (
        <Card>
          <details>
            <summary className="text-lg font-bold">See the evidence review</summary>
            <ul className="mt-4 space-y-2 text-sm">
              {challenge.evidence.map((e) => {
                const picked = responses.evidenceIds.includes(e.id)
                const good = picked === e.relevant
                const Icon = good ? CheckCircle2 : XCircle
                return (
                  <li key={e.id} className="flex gap-2">
                    <Icon size={16} className={cx('mt-0.5 shrink-0', good ? 'text-success' : 'text-warning')} aria-hidden />
                    <span><strong>{e.label}</strong> ({e.relevant ? 'warning sign' : 'not a warning sign'}, {picked ? 'you flagged it' : 'you did not flag it'}): {e.why}</span>
                  </li>
                )
              })}
            </ul>
          </details>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-bold">Suggested next challenge</h2>
          <p className="mt-2 text-lg font-extrabold">{next.challenge.title}</p>
          <p className="mt-1 text-sm text-muted">{next.reason}</p>
          <Link to={`/candidate/challenge/${next.challenge.id}`} className={cx(buttonClass('secondary'), 'mt-4')}>Try this challenge</Link>
        </Card>
        <Card>
          <h2 className="mb-2 font-bold">Personalised learning</h2>
          <ul className="space-y-3 text-sm">{tips.map((t) => <li key={t.title}><strong className="block">{t.title}</strong>{t.tip}</li>)}</ul>
        </Card>
      </div>

      <Card className="bg-canvas">
        <h2 className="flex items-center gap-2 font-bold"><Info size={18} aria-hidden /> About this result</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{ev.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
      </Card>
    </div>
  )
}
