import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Lightbulb } from 'lucide-react'
import { Badge, BandBadge, Card, PageHeader, Progress, ScoreRing, buttonClass, cx } from '../../components/ui'
import { DEMONSTRATED, learningTips, passportScore, recommend, skillSummary } from '../../domain/insights'
import { allChallenges, useStore } from '../../store/store'

export const formatDate = (d: string) => new Date(d).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Dashboard() {
  const state = useStore()
  const { profile, attempts, drafts } = state
  const challenges = allChallenges(state)
  const skills = skillSummary(attempts)
  const demonstrated = skills.filter((s) => s.score >= DEMONSTRATED)
  const score = passportScore(attempts)
  const draft = Object.entries(drafts).sort((a, b) => b[1].savedAt.localeCompare(a[1].savedAt))[0]
  const draftChallenge = draft && challenges.find((c) => c.id === draft[0])
  const rec = recommend(challenges, attempts, profile)
  // The walkthrough always leads with the SOC simulation until it is done.
  const soc = challenges.find((c) => c.id === 'soc-phishing')!
  const featured = draftChallenge ?? (state.demoMode && !attempts.some((a) => a.challengeId === soc.id) ? soc : rec.challenge)
  const reason = draftChallenge ? 'Your answers are saved. Pick up where you left off.' : featured.id === soc.id && state.demoMode ? 'The walkthrough challenge: a live-style SOC incident.' : rec.reason
  const tips = learningTips(attempts)
  const done = new Set(attempts.map((a) => a.challengeId)).size

  return (
    <>
      <PageHeader title={`Welcome${profile ? `, ${profile.name}` : ''}`} intro={profile ? `Working towards: ${profile.goal.toLowerCase()} · ${profile.interests.join(', ')}` : 'Set up your profile for better recommendations.'}>
        {!profile && <Link to="/onboarding" className={buttonClass('secondary')}>Set up profile</Link>}
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-primary/40 lg:col-span-2">
          <p className="text-sm font-semibold text-primary-hover">{draftChallenge ? 'Continue your challenge' : 'Recommended challenge'}</p>
          <h2 className="mt-1 text-2xl font-extrabold">{featured.title}</h2>
          <p className="mt-2 text-muted">{featured.summary}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="lavender">{featured.category}</Badge><Badge>{featured.difficulty}</Badge><Badge><Clock size={12} aria-hidden /> {featured.minutes} min</Badge>
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-muted"><Lightbulb size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden />{reason}</p>
          <Link to={`/candidate/challenge/${featured.id}`} className={cx(buttonClass('primary', 'lg'), 'mt-5')}>
            {draftChallenge ? 'Continue challenge' : 'Start challenge'} <ArrowRight size={18} aria-hidden />
          </Link>
        </Card>

        <Card className="flex flex-col items-center text-center">
          <h2 className="mb-3 font-bold">Skill passport score</h2>
          {score === null ? <p className="my-6 text-sm text-muted">No score yet. Complete a challenge to add your first evidence.</p> : <ScoreRing score={score} label="Skill passport score" size={128} />}
          <p className="mt-3 text-sm text-muted">Average of your best score in each assessed skill.</p>
          <Link to="/candidate/passport" className={cx(buttonClass('ghost'), 'mt-2')}>View skill passport</Link>
        </Card>

        <Card>
          <h2 className="font-bold">Career readiness summary</h2>
          <p className="mt-2 text-3xl font-extrabold">{demonstrated.length}<span className="text-base font-semibold text-muted"> of {skills.length} assessed skills demonstrated</span></p>
          <p className="mt-2 mb-3 text-sm text-muted">{done} of {challenges.length} challenges completed</p>
          <Progress value={(done / challenges.length) * 100} label="Challenges completed" tone="success" />
          <p className="mt-3 text-xs text-muted">This summarises simulated practice. It does not guarantee job readiness.</p>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-3 font-bold">Demonstrated skills</h2>
          {!skills.length && <p className="text-sm text-muted">Your skills appear here after your first assessment.</p>}
          <ul className="grid gap-4 sm:grid-cols-2">
            {skills.map((s) => (
              <li key={s.name}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm font-semibold"><span>{s.name}</span><span>{s.score}</span></div>
                <Progress value={s.score} label={s.name} />
                <div className="mt-1.5"><BandBadge score={s.score} /></div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-3 font-bold">Recent activity</h2>
          {!attempts.length && !draftChallenge && <p className="text-sm text-muted">Nothing yet. Your completed assessments will be listed here.</p>}
          <ul className="divide-y divide-line">
            {draftChallenge && <li className="flex justify-between gap-3 py-3 text-sm"><span>In progress: <strong>{draftChallenge.title}</strong></span><span className="text-muted">Saved</span></li>}
            {[...attempts].reverse().slice(0, 4).map((a) => (
              <li key={a.id}>
                <Link to={`/candidate/results/${a.id}`} className="flex items-center justify-between gap-3 rounded-lg py-3 text-sm hover:bg-canvas">
                  <span><strong>{a.challengeTitle}</strong><span className="block text-muted">{formatDate(a.submittedAt)}{a.sample ? ' · preloaded sample' : ''}</span></span>
                  <span className="flex items-center gap-2 font-bold">{a.evaluation.overall}<ArrowRight size={14} aria-hidden /></span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-3 font-bold">Learning recommendations</h2>
          {!tips.length && <p className="text-sm text-muted">Personalised tips appear after your first assessment.</p>}
          <ul className="space-y-3">
            {tips.map((t) => <li key={t.title} className="rounded-xl bg-lavender p-3 text-sm"><strong className="block">{t.title}</strong>{t.tip}</li>)}
          </ul>
        </Card>
      </div>
    </>
  )
}
