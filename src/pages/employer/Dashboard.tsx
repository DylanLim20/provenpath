import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, BookmarkCheck, CheckCircle2, CircleDashed, EyeOff, Loader2, Minus, Scale, Sparkles } from 'lucide-react'
import { Badge, Button, Card, Dialog, EmptyState, PageHeader, buttonClass, cx, inputClass } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { ROLES } from '../../data/people'
import { matchRole, type Match } from '../../domain/insights'
import { draftMessage } from '../../services/ai'
import { actions, useStore } from '../../store/store'
import { useBlind } from './blind'
import { displayName, useCandidates } from './shared'

export function SkillRows({ match }: { match: Match }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {match.rows.map((r) => {
        const [Icon, text, tone] = r.score === null ? [Minus, 'No evidence yet', 'text-muted'] as const
          : r.score >= r.target ? [CheckCircle2, `${r.score} · meets ${r.target}`, 'text-success'] as const
          : [CircleDashed, `${r.score} · below ${r.target}`, 'text-warning'] as const
        return (
          <li key={r.name} className="flex justify-between gap-3">
            <span>{r.name}</span>
            <span className={cx('flex items-center gap-1 font-semibold', tone)}><Icon size={14} aria-hidden />{text}</span>
          </li>
        )
      })}
    </ul>
  )
}

export default function EmployerDashboard() {
  const state = useStore()
  const toast = useToast()
  const candidates = useCandidates()
  const [blind, setBlind] = useBlind()
  const [roleId, setRoleId] = useState(ROLES[0].id)
  const [mustHave, setMustHave] = useState<string[]>([])
  const [shortOnly, setShortOnly] = useState(false)
  const [sort, setSort] = useState<'evidence' | 'name'>('evidence')
  const role = ROLES.find((r) => r.id === roleId)!
  const [invite, setInvite] = useState<{ id: string; name: string; text: string; mode: 'live' | 'demo' | null; busy: boolean } | null>(null)
  const draftInvite = async (id: string, name: string) => {
    setInvite({ id, name, text: '', mode: null, busy: true })
    const out = await draftMessage({ kind: 'interview', candidateName: name, role: role.title, company: role.company })
    setInvite({ id, name, text: out.text, mode: out.mode, busy: false })
    if (out.notice) toast(out.notice)
  }
  const sendInvite = () => {
    if (!invite) return
    actions.invite(invite.id, invite.name, role.id, invite.text.trim())
    toast(`Interview invite sent to ${invite.name}`)
    setInvite(null)
  }

  const matches = candidates
    .map((c) => matchRole(c, role))
    .filter((m) => mustHave.every((s) => m.rows.some((r) => r.name === s && r.score !== null && r.score >= r.target)))
    .filter((m) => !shortOnly || state.shortlist.includes(m.candidate.id))
    .sort((a, b) => sort === 'name'
      ? displayName(a.candidate, candidates, blind).localeCompare(displayName(b.candidate, candidates, blind))
      : b.met - a.met || b.covered - a.covered || (b.average ?? 0) - (a.average ?? 0))

  return (
    <>
      <PageHeader eyebrow="Employer portal" title="Discover candidates by demonstrated skill" intro="Pick a role, then read the evidence. ProvenPath never rejects anyone: you make the decision.">
        <Link to="/employer/compare" className={buttonClass('primary')}><Scale size={16} aria-hidden /> Compare selected ({state.compare.length}/3)</Link>
      </PageHeader>

      <Card className="mb-4">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className="text-sm font-semibold">Job role
              <select className={`${inputClass} mt-1`} value={roleId} onChange={(e) => { setRoleId(e.target.value); setMustHave([]) }}>
                {ROLES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              </select>
            </label>
            <p className="mt-2 text-sm text-muted">{role.summary}</p>
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">Required skills <span className="font-normal text-muted">(select to filter to candidates meeting the target)</span></legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {role.skills.map((s) => {
                const on = mustHave.includes(s.name)
                return (
                  <button key={s.name} aria-pressed={on} onClick={() => setMustHave((x) => (on ? x.filter((y) => y !== s.name) : [...x, s.name]))}
                    className={cx('rounded-full border px-3 py-1.5 text-sm font-semibold', on ? 'border-primary bg-primary text-on-primary' : 'border-field bg-surface hover:border-primary')}>
                    {on ? '✓ ' : '+ '}{s.name} ≥ {s.target}
                  </button>
                )
              })}
            </div>
          </fieldset>
        </div>
      </Card>

      <div className="mb-4 flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={shortOnly} onChange={(e) => setShortOnly(e.target.checked)} /> Shortlist only ({state.shortlist.length})</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={blind} onChange={(e) => setBlind(e.target.checked)} /> <EyeOff size={14} aria-hidden /> Hide names</label>
        <label className="flex items-center gap-2">Order by
          <select className="rounded-lg border border-field bg-surface px-2 py-1" value={sort} onChange={(e) => setSort(e.target.value as 'evidence' | 'name')}>
            <option value="evidence">Required skills met</option><option value="name">Name</option>
          </select>
        </label>
        <p className="text-muted" aria-live="polite">{matches.length} candidate{matches.length === 1 ? '' : 's'} · synthetic profiles{candidates[0].isYou ? ' plus this browser’s candidate' : ''}</p>
      </div>
      <p className="mb-4 text-xs text-muted">Ordering uses only assessed skills: targets met, then coverage, then average. It is a reading aid, not a hiring ranking. No photos, age, gender, ethnicity or personal details are collected.</p>

      {!matches.length && (
        <EmptyState title="No candidates match these filters" body="Missing evidence is not the same as missing ability.">
          <Button onClick={() => { setMustHave([]); setShortOnly(false) }}>Clear filters</Button>
        </EmptyState>
      )}
      <ul className="grid gap-4 lg:grid-cols-2">
        {matches.map((m) => {
          const c = m.candidate
          const name = displayName(c, candidates, blind)
          const short = state.shortlist.includes(c.id)
          const comparing = state.compare.includes(c.id)
          return (
            <li key={c.id}>
              <Card className={cx('flex h-full flex-col', c.isYou && 'border-primary')}>
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold">{name}</h2>
                    <p className="text-sm text-muted">{blind ? `Goal: ${c.goal}` : `${c.headline} · ${c.goal}`}</p>
                  </div>
                  {c.isYou ? <Badge tone="lavender">From this demo</Badge> : <Badge>Synthetic</Badge>}
                </div>
                <p className="mb-3 text-sm font-semibold">{m.met} of {m.rows.length} required skills meet target · {m.covered} have evidence</p>
                <SkillRows match={m} />
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <Link to={`/employer/candidates/${c.id}?role=${role.id}`} className={buttonClass('secondary', 'sm')}>Check profile</Link>
                  {state.applications.some((a) => a.candidateId === c.id && a.roleId === role.id)
                    ? <Link to="/employer/board" className={buttonClass('ghost', 'sm')}>On hiring board</Link>
                    : <Button size="sm" onClick={() => void draftInvite(c.id, c.name)}>Invite to interview</Button>}
                  <Button size="sm" variant="secondary" aria-pressed={short} onClick={() => { actions.toggleShortlist(c.id); toast(short ? `${name} removed from shortlist` : `${name} shortlisted`) }}>
                    {short ? <BookmarkCheck size={14} aria-hidden /> : <Bookmark size={14} aria-hidden />} {short ? 'Shortlisted' : 'Shortlist'}
                  </Button>
                  <Button size="sm" variant="secondary" aria-pressed={comparing} disabled={!comparing && state.compare.length >= 3}
                    onClick={() => { actions.toggleCompare(c.id); toast(comparing ? `${name} removed from comparison` : `${name} added to comparison`) }}>
                    <Scale size={14} aria-hidden /> {comparing ? 'In comparison' : state.compare.length >= 3 ? 'Comparison full' : 'Compare'}
                  </Button>
                </div>
              </Card>
            </li>
          )
        })}
      </ul>

      <Dialog open={!!invite} title={invite ? `Invite to interview: ${invite.name}` : ''} onClose={() => setInvite(null)}>
        {invite && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {invite.busy ? <Badge tone="lavender"><Loader2 size={12} className="animate-spin" aria-hidden /> Writing</Badge>
                : <Badge tone="lavender"><Sparkles size={12} aria-hidden /> {invite.mode === 'live' ? 'AI draft' : 'Template'}</Badge>}
              <Button size="sm" variant="ghost" className="ml-auto" disabled={invite.busy} onClick={() => void draftInvite(invite.id, invite.name)}>Rewrite</Button>
            </div>
            <label className="block text-sm font-semibold">
              <span className="sr-only">Message</span>
              <textarea className={`${inputClass} min-h-64 font-normal`} value={invite.text} disabled={invite.busy}
                onChange={(e) => setInvite({ ...invite, text: e.target.value })} />
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setInvite(null)}>Cancel</Button>
              <Button disabled={invite.busy || invite.text.trim().length < 10} onClick={sendInvite}>Send</Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}
