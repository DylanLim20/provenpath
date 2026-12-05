import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Circle, Clock, PencilLine } from 'lucide-react'
import { Badge, Button, Card, EmptyState, PageHeader, inputClass } from '../../components/ui'
import { CATEGORIES } from '../../data/challenges'
import { allChallenges, useStore } from '../../store/store'

export default function Library() {
  const state = useStore()
  const [category, setCategory] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const shown = allChallenges(state).filter((c) => (!category || c.category === category) && (!difficulty || c.difficulty === difficulty))
  const clear = () => { setCategory(''); setDifficulty('') }

  return (
    <>
      <PageHeader title="Challenge library" intro="Pick a workplace simulation. Each one adds evidence to your skill passport." />
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold">Career category
          <select className={`${inputClass} mt-1 min-w-52`} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Difficulty
          <select className={`${inputClass} mt-1 min-w-40`} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">All levels</option>
            {['Beginner', 'Intermediate', 'Advanced'].map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <p className="py-2.5 text-sm text-muted" aria-live="polite">{shown.length} challenge{shown.length === 1 ? '' : 's'}</p>
      </div>

      {!shown.length && (
        <EmptyState title="No challenges match" body="Try a different category or difficulty."><Button onClick={clear}>Clear filters</Button></EmptyState>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => {
          const attempt = state.attempts.filter((a) => a.challengeId === c.id).at(-1)
          const drafting = !!state.drafts[c.id]
          const [Icon, status] = drafting ? [PencilLine, 'In progress'] : attempt ? [CheckCircle2, `Completed · ${attempt.evaluation.overall}/100`] : [Circle, 'Not started']
          return (
            <li key={c.id}>
              <Link to={`/candidate/challenge/${c.id}`} className="group block h-full rounded-2xl">
                <Card className="flex h-full flex-col transition-all group-hover:-translate-y-0.5 group-hover:border-primary">
                  <div className="mb-3 flex flex-wrap gap-2"><Badge tone="lavender">{c.category}</Badge><Badge>{c.difficulty}</Badge>{c.generated && <Badge tone="warning">Generated</Badge>}</div>
                  <h2 className="font-bold">{c.title}</h2>
                  <p className="mt-1 mb-4 text-sm text-muted">{c.summary}</p>
                  <p className="mt-auto text-xs font-semibold text-muted">Skills: {c.skills.map((s) => s.name).join(' · ')}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
                    <span className="flex items-center gap-1.5 text-muted"><Clock size={14} aria-hidden />{c.minutes} min</span>
                    <span className={`flex items-center gap-1.5 font-semibold ${attempt && !drafting ? 'text-success' : 'text-muted'}`}><Icon size={14} aria-hidden />{status}</span>
                  </div>
                  <span className="mt-3 flex items-center gap-1 text-sm font-bold text-primary-hover">{drafting ? 'Continue' : attempt ? 'Try again' : 'Start'} <ArrowRight size={14} aria-hidden /></span>
                </Card>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
