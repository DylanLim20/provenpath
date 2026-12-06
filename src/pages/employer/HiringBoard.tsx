import { useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Loader2, Sparkles, Trash2 } from 'lucide-react'
import { Badge, Button, Dialog, PageHeader, cx, inputClass } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { ROLES } from '../../data/people'
import type { Application, MessageKind, Stage } from '../../domain/types'
import { draftMessage, templateMessage } from '../../services/ai'
import { actions, useStore } from '../../store/store'

/** Each column has its own colour: a strip on top and a light tint behind the cards. */
const COLUMNS: { id: Stage; label: string; dot: string; tint: string }[] = [
  { id: 'new', label: 'Not replied', dot: 'bg-warning', tint: 'border-t-warning bg-warning-bg/50' },
  { id: 'interview', label: 'Interview', dot: 'bg-primary', tint: 'border-t-primary bg-lavender' },
  { id: 'offer', label: 'Offer', dot: 'bg-success', tint: 'border-t-success bg-success-bg/60' },
  { id: 'rejected', label: 'Rejected', dot: 'bg-danger', tint: 'border-t-danger bg-danger-bg/50' },
  { id: 'settled', label: 'Settled', dot: 'bg-muted', tint: 'border-t-muted bg-muted/8' },
]
const LABEL = Object.fromEntries(COLUMNS.map((c) => [c.id, c.label])) as Record<Stage, string>

type Target = Stage | 'trash'

/** Which moves make sense from each column. Trash is only for applicants never replied to. */
const MOVES: Record<Stage, Target[]> = {
  new: ['interview', 'rejected', 'trash'],
  interview: ['offer', 'rejected'],
  offer: ['settled', 'rejected'],
  rejected: [],
  settled: [],
}

const kindFor = (from: Stage, to: Target): MessageKind =>
  to === 'trash' ? 'quick-no' : to === 'interview' ? 'interview' : to === 'offer' ? 'offer' : to === 'settled' ? 'hired' : from === 'new' ? 'reject' : 'reject-after-interview'

const ACTION_LABEL: Record<MessageKind, string> = {
  'quick-no': 'Quick “no thank you”', reject: 'Formal rejection', interview: 'Invite to interview',
  offer: 'Send offer letter', 'reject-after-interview': 'Reject after interview', hired: 'Mark as hired',
}

const role = (id: string) => ROLES.find((r) => r.id === id) ?? ROLES[0]
const days = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000))
const date = (iso: string) => new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })

interface Compose { app: Application; to: Stage; kind: MessageKind; text: string; mode: 'live' | 'demo' | null; busy: boolean }

export default function HiringBoard() {
  const { applications } = useStore()
  const toast = useToast()
  const [view, setView] = useState<'board' | 'history'>('board')
  const [over, setOver] = useState<Target | null>(null)
  const [dragging, setDragging] = useState<Application | null>(null)
  const [picked, setPicked] = useState<Application | null>(null)
  const [compose, setCompose] = useState<Compose | null>(null)

  const waiting = applications.filter((a) => a.stage === 'new')
  const oldest = waiting.length ? Math.max(...waiting.map((a) => days(a.appliedAt))) : 0

  const draft = async (c: Compose) => {
    setCompose({ ...c, busy: true })
    const r = role(c.app.roleId)
    const out = await draftMessage({ kind: c.kind, candidateName: c.app.candidateName, role: r.title, company: r.company })
    setCompose({ ...c, text: out.text, mode: out.mode, busy: false })
    if (out.notice) toast(out.notice)
  }

  const go = (app: Application, to: Target) => {
    setPicked(null)
    if (!MOVES[app.stage].includes(to)) return
    const kind = kindFor(app.stage, to)
    if (to === 'trash') {
      const r = role(app.roleId)
      actions.move(app.id, 'rejected', { kind, text: templateMessage({ kind, candidateName: app.candidateName, role: r.title, company: r.company }) })
      toast(`Reply sent to ${app.candidateName}`)
      return
    }
    void draft({ app, to, kind, text: '', mode: null, busy: true })
  }

  const send = () => {
    if (!compose) return
    actions.move(compose.app.id, compose.to, { kind: compose.kind, text: compose.text.trim() })
    toast(`Sent to ${compose.app.candidateName}`)
    setCompose(null)
  }

  const zone = (target: Target) => ({
    onDragOver: (e: DragEvent) => {
      if (dragging && MOVES[dragging.stage].includes(target)) { e.preventDefault(); setOver(target) }
    },
    onDragLeave: () => setOver((o) => (o === target ? null : o)),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      setOver(null)
      if (dragging) go(dragging, target)
      setDragging(null)
    },
  })
  const canDrop = (t: Target) => !!dragging && MOVES[dragging.stage].includes(t)

  return (
    <div>
      <PageHeader eyebrow="Employer" title="Hiring board">
        <div role="group" aria-label="View" className="flex rounded-xl border border-line bg-canvas p-1">
          {(['board', 'history'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
              className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold capitalize', view === v ? 'bg-surface text-primary-hover shadow-sm' : 'text-muted hover:text-ink')}>{v}</button>
          ))}
        </div>
      </PageHeader>

      {waiting.length > 0 && (
        <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-warning-ink">
          <Clock size={16} aria-hidden /> {waiting.length} not replied · oldest {oldest} days
        </p>
      )}

      {view === 'board' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const items = applications.filter((a) => a.stage === col.id)
            return (
              <section key={col.id} aria-label={col.label} {...zone(col.id)}
                className={cx('min-h-40 rounded-2xl border border-t-4 p-4 transition-colors', col.tint,
                  over === col.id ? 'border-primary' : canDrop(col.id) ? 'border-dashed border-primary' : 'border-x-line border-b-line')}>
                <h2 className="mb-3 flex items-center gap-2 font-bold">
                  <span className={cx('size-2.5 rounded-full', col.dot)} aria-hidden /> {col.label}
                  <span className="ml-auto text-sm font-normal text-muted">{items.length}</span>
                </h2>
                <ul className="space-y-2">
                  {items.map((a) => {
                    const wait = days(a.appliedAt)
                    const last = a.messages.at(-1)
                    return (
                      <li key={a.id}>
                        <button draggable={MOVES[a.stage].length > 0}
                          onDragStart={(e) => { e.dataTransfer.setData('text/plain', a.id); setDragging(a) }}
                          onDragEnd={() => { setDragging(null); setOver(null) }}
                          onClick={() => setPicked(a)}
                          className={cx('w-full rounded-xl border border-line bg-surface p-3 text-left shadow-sm hover:border-primary',
                            MOVES[a.stage].length > 0 && 'cursor-grab active:cursor-grabbing', dragging?.id === a.id && 'opacity-50')}>
                          <span className="block font-semibold">{a.candidateName}</span>
                          <span className="block text-sm text-muted">{role(a.roleId).title}</span>
                          <span className="mt-2 flex flex-wrap gap-1">
                            {a.stage === 'new'
                              ? <Badge tone={wait >= 7 ? 'danger' : wait >= 3 ? 'warning' : 'neutral'}><Clock size={12} aria-hidden /> {wait} days</Badge>
                              : last && <Badge>{date(last.sentAt)}</Badge>}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
          <section aria-label="Quick reject" {...zone('trash')}
            className={cx('grid min-h-40 place-content-center rounded-2xl border-2 border-dashed p-4 text-center transition-colors',
              over === 'trash' ? 'border-danger bg-danger-bg text-danger' : canDrop('trash') ? 'border-danger text-danger' : 'border-line text-muted')}>
            <Trash2 className="mx-auto mb-2" aria-hidden />
            <p className="font-semibold">Drop to reject and notify</p>
          </section>
        </div>
      ) : (
        <History applications={applications} />
      )}

      <Dialog open={!!picked} title={picked?.candidateName ?? ''} onClose={() => setPicked(null)}>
        {picked && (
          <div className="space-y-4">
            <p className="text-sm text-muted">{role(picked.roleId).title} · {LABEL[picked.stage]}</p>
            {picked.candidateId && (
              <Link className="text-sm font-semibold text-primary-hover underline" to={`/employer/candidates/${picked.candidateId}?role=${picked.roleId}`}>Check profile</Link>
            )}
            {MOVES[picked.stage].length > 0 && (
              <div className="grid gap-2">
                {MOVES[picked.stage].map((t) => {
                  const kind = kindFor(picked.stage, t)
                  return <Button key={t} variant={t === 'trash' || t === 'rejected' ? 'secondary' : 'primary'} onClick={() => go(picked, t)}>{ACTION_LABEL[kind]}</Button>
                })}
              </div>
            )}
            <Thread app={picked} />
            <div className="flex justify-end"><Button variant="ghost" onClick={() => setPicked(null)}>Close</Button></div>
          </div>
        )}
      </Dialog>

      <Dialog open={!!compose} title={compose ? `${ACTION_LABEL[compose.kind]}: ${compose.app.candidateName}` : ''} onClose={() => setCompose(null)}>
        {compose && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {compose.busy ? <Badge tone="lavender"><Loader2 size={12} className="animate-spin" aria-hidden /> Writing</Badge>
                : <Badge tone="lavender"><Sparkles size={12} aria-hidden /> {compose.mode === 'live' ? 'AI draft' : 'Template'}</Badge>}
              <Button size="sm" variant="ghost" className="ml-auto" disabled={compose.busy} onClick={() => void draft(compose)}>Rewrite</Button>
            </div>
            <label className="block text-sm font-semibold">
              <span className="sr-only">Message</span>
              <textarea className={`${inputClass} min-h-64 font-normal`} value={compose.text} disabled={compose.busy}
                onChange={(e) => setCompose({ ...compose, text: e.target.value })} />
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCompose(null)}>Cancel</Button>
              <Button disabled={compose.busy || compose.text.trim().length < 10} onClick={send}>Send</Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}

function Thread({ app }: { app: Application }) {
  if (!app.messages.length) return null
  return (
    <ul className="space-y-2 border-t border-line pt-3">
      {app.messages.map((m, i) => (
        <li key={i} className="text-sm">
          <p className="font-semibold">{ACTION_LABEL[m.kind]} <span className="font-normal text-muted">· {date(m.sentAt)}</span></p>
          <p className="line-clamp-3 whitespace-pre-line text-muted">{m.text}</p>
        </li>
      ))}
    </ul>
  )
}

const FILTERS: { id: string; label: string; test: (a: Application) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'new', label: 'Not replied', test: (a) => a.stage === 'new' },
  { id: 'open', label: 'Not settled', test: (a) => a.stage === 'interview' || a.stage === 'offer' },
  { id: 'approved', label: 'Approved', test: (a) => a.stage === 'offer' || a.stage === 'settled' },
  { id: 'rejected', label: 'Rejected', test: (a) => a.stage === 'rejected' },
]

function History({ applications }: { applications: Application[] }) {
  const [filter, setFilter] = useState('all')
  const f = FILTERS.find((x) => x.id === filter)!
  const rows = [...applications].filter(f.test).sort((a, b) => b.appliedAt.localeCompare(a.appliedAt))
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <button key={x.id} onClick={() => setFilter(x.id)} aria-pressed={filter === x.id}
            className={cx('rounded-full border px-3 py-1 text-sm font-semibold', filter === x.id ? 'border-primary bg-lavender text-primary-hover' : 'border-line text-muted hover:text-ink')}>
            {x.label} <span className="font-normal">{applications.filter(x.test).length}</span>
          </button>
        ))}
      </div>
      {rows.length === 0 ? <p className="text-muted">None</p> : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {rows.map((a) => (
            <li key={a.id}>
              <details className="group p-4">
                <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-semibold">{a.candidateName}</span>
                  <span className="text-sm text-muted">{role(a.roleId).title}</span>
                  <span className="ml-auto flex items-center gap-2 text-sm text-muted">
                    Applied {date(a.appliedAt)}
                    <Badge tone={a.stage === 'rejected' ? 'danger' : a.stage === 'new' ? 'warning' : a.stage === 'settled' || a.stage === 'offer' ? 'success' : 'lavender'}>{LABEL[a.stage]}</Badge>
                  </span>
                </summary>
                <div className="mt-3"><Thread app={a} /></div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
