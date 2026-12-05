import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Progress, cx, inputClass } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { ROLES } from '../../data/people'
import { matchRole } from '../../domain/insights'
import type { StudyLevel } from '../../domain/types'
import { templateMessage } from '../../services/ai'
import { actions, useStore } from '../../store/store'
import { useCandidates } from './shared'

/** Whole months from now until the given YYYY-MM; zero or less means already graduated. */
function monthsLeft(gradMonth: string, now = new Date()) {
  const [y, m] = gradMonth.split('-').map(Number)
  return (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth())
}

const LEVELS: ('All' | StudyLevel)[] = ['All', 'Diploma', 'Degree', 'Graduated']

export default function Pipeline() {
  const { applications } = useStore()
  const toast = useToast()
  const candidates = useCandidates().filter((c) => c.study)
  const [roleId, setRoleId] = useState(ROLES[0].id)
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('All')
  const role = ROLES.find((r) => r.id === roleId)!

  const rows = candidates
    .filter((c) => level === 'All' || c.study!.level === level)
    .map((c) => {
      const m = matchRole(c, role)
      return { c, ready: Math.round((m.met / role.skills.length) * 100), left: monthsLeft(c.study!.gradMonth) }
    })
    .sort((a, b) => b.ready - a.ready)

  const invite = (id: string, name: string) => {
    actions.invite(id, name, role.id, templateMessage({ kind: 'interview', candidateName: name, role: role.title, company: role.company }))
    toast(`Interview invite sent to ${name}`)
  }

  return (
    <div>
      <PageHeader eyebrow="Employer" title="Talent pipeline">
        <label className="text-sm font-semibold">
          <span className="sr-only">Role</span>
          <select className={inputClass} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            {ROLES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </label>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-2">
        {LEVELS.map((l) => (
          <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l}
            className={cx('rounded-full border px-3 py-1 text-sm font-semibold', level === l ? 'border-primary bg-lavender text-primary-hover' : 'border-line text-muted hover:text-ink')}>{l}</button>
        ))}
      </div>

      {rows.length === 0 ? <p className="text-muted">None</p> : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map(({ c, ready, left }) => {
            const app = applications.find((a) => a.candidateId === c.id && a.roleId === role.id)
            return (
              <Card key={c.id} className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold">{c.name}</h2>
                  {c.isYou && <Badge tone="lavender">You</Badge>}
                  <span className="ml-auto">
                    <Badge tone={left > 0 ? 'lavender' : 'neutral'}>
                      <GraduationCap size={12} aria-hidden /> {left > 0 ? `${left} months left` : 'Graduated'}
                    </Badge>
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">{c.study!.level === 'Not studying' ? c.study!.field : `${c.study!.level} · ${c.study!.field}`}</p>
                <div className="mt-4 mb-1 flex justify-between text-sm"><span className="font-semibold">Ready for this role</span><span>{ready}%</span></div>
                <Progress value={ready} label={`${c.name} readiness`} tone={ready === 100 ? 'success' : 'primary'} />
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Link className="rounded-xl px-3 py-1.5 text-sm font-semibold text-primary-hover hover:bg-lavender" to={`/employer/candidates/${c.id}?role=${role.id}`}>Evidence</Link>
                  {app ? <Badge>On hiring board</Badge> : <Button size="sm" onClick={() => invite(c.id, c.name)}>Invite early</Button>}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
