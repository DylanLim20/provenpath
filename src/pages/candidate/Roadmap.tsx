import { Link } from 'react-router-dom'
import { BookOpen, Check, Hammer, Send, Target } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Progress, buttonClass, cx } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { ROADMAPS, type RoadmapStep, type StepKind } from '../../data/roadmaps'
import { DEMONSTRATED, skillSummary } from '../../domain/insights'
import { actions, useStore, YOU_ID } from '../../store/store'

const KIND: Record<StepKind, { label: string; icon: typeof BookOpen }> = {
  learn: { label: 'Learn', icon: BookOpen },
  prove: { label: 'Prove', icon: Target },
  build: { label: 'Build', icon: Hammer },
  apply: { label: 'Apply', icon: Send },
}

export default function Roadmap() {
  const state = useStore()
  const toast = useToast()
  const map = ROADMAPS.find((r) => r.id === state.roadmap)

  if (!map)
    return (
      <div>
        <PageHeader eyebrow="Career roadmap" title="What do you want to be?" />
        <div className="grid gap-4 sm:grid-cols-2">
          {ROADMAPS.map((r) => (
            <button key={r.id} onClick={() => actions.setRoadmap(r.id)} className="rounded-2xl border border-line bg-surface p-6 text-left shadow-card hover:border-primary">
              <span className="block text-lg font-bold">{r.title}</span>
              <span className="mt-1 block text-sm text-muted">{r.summary}</span>
              <span className="mt-3 block text-sm text-muted">{r.steps.length} steps</span>
            </button>
          ))}
        </div>
      </div>
    )

  const skills = skillSummary(state.attempts)
  const proven = (s: RoadmapStep) => {
    const found = skills.find((k) => k.name === s.skill)
    return found && found.score >= DEMONSTRATED ? found.score : null
  }
  const applied = state.applications.some((a) => a.candidateId === YOU_ID && a.roleId === map.roleId)
  const isDone = (s: RoadmapStep) => s.kind === 'prove' ? proven(s) !== null : s.kind === 'apply' ? applied : state.roadmapDone.includes(s.id)
  const done = map.steps.filter(isDone).length
  const ready = Math.round((done / map.steps.length) * 100)

  const apply = () => {
    actions.apply(map.roleId, state.profile?.name || 'Demo candidate')
    toast('Application sent')
  }

  return (
    <div>
      <PageHeader eyebrow="Career roadmap" title={map.title} intro={map.summary}>
        <Button variant="secondary" onClick={() => actions.setRoadmap(null)}>Change role</Button>
      </PageHeader>

      <Card className="mb-6">
        <div className="mb-2 flex items-baseline justify-between">
          <p className="font-semibold">Ready</p>
          <p className="text-2xl font-extrabold">{ready}%</p>
        </div>
        <Progress value={ready} label="Roadmap progress" tone={ready === 100 ? 'success' : 'primary'} />
        <p className="mt-2 text-sm text-muted">{done} of {map.steps.length} steps · sample roadmap</p>
      </Card>

      <ol className="relative space-y-3 border-l-2 border-line pl-6">
        {map.steps.map((s) => {
          const ok = isDone(s)
          const score = s.kind === 'prove' ? proven(s) : null
          const Icon = KIND[s.kind].icon
          return (
            <li key={s.id} className="relative">
              <span className={cx('absolute top-5 -left-[2.1rem] grid size-6 place-content-center rounded-full border-2',
                ok ? 'border-success bg-success text-white' : 'border-line bg-surface')} aria-hidden>
                {ok && <Check size={14} strokeWidth={3} />}
              </span>
              <Card className={cx('flex flex-wrap items-center gap-4 p-4', ok && 'opacity-80')}>
                <Icon className="shrink-0 text-primary" aria-hidden />
                <div className="min-w-48 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {s.title} <Badge>{KIND[s.kind].label}</Badge>
                    {score !== null && <Badge tone="success">{s.skill} {score}</Badge>}
                  </p>
                  <p className="text-sm text-muted">{s.detail}</p>
                </div>
                {s.kind === 'prove' && !ok && s.challengeId && (
                  <Link className={buttonClass('primary', 'sm')} to={`/candidate/challenge/${s.challengeId}`}>Start challenge</Link>
                )}
                {(s.kind === 'learn' || s.kind === 'build') && (
                  <Button size="sm" variant={ok ? 'ghost' : 'secondary'} aria-pressed={ok} onClick={() => actions.toggleStep(s.id)}>{ok ? 'Done' : 'Mark done'}</Button>
                )}
                {s.kind === 'apply' && (applied
                  ? <Link className={buttonClass('ghost', 'sm')} to="/candidate/applications">Applied</Link>
                  : <Button size="sm" onClick={apply}>Apply now</Button>)}
              </Card>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
