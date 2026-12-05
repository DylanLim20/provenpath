import { Badge, Card, PageHeader } from '../../components/ui'
import { ROLES } from '../../data/people'
import type { Stage } from '../../domain/types'
import { useStore, YOU_ID } from '../../store/store'

const STATUS: Record<Stage, { label: string; tone: 'neutral' | 'lavender' | 'success' | 'warning' | 'danger' }> = {
  new: { label: 'Waiting', tone: 'warning' },
  interview: { label: 'Interview', tone: 'lavender' },
  offer: { label: 'Offer', tone: 'success' },
  rejected: { label: 'Not selected', tone: 'danger' },
  settled: { label: 'Hired', tone: 'success' },
}

const date = (iso: string) => new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Applications() {
  const mine = useStore().applications.filter((a) => a.candidateId === YOU_ID)
  return (
    <div>
      <PageHeader eyebrow="Candidate" title="My applications" />
      {mine.length === 0 ? <p className="text-muted">None</p> : (
        <div className="space-y-4">
          {mine.map((a) => {
            const role = ROLES.find((r) => r.id === a.roleId)
            return (
              <Card key={a.id} className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold">{role?.title ?? a.roleId}</h2>
                  <span className="text-sm text-muted">{role?.company}</span>
                  <span className="ml-auto"><Badge tone={STATUS[a.stage].tone}>{STATUS[a.stage].label}</Badge></span>
                </div>
                <p className="mt-1 text-sm text-muted">Applied {date(a.appliedAt)}</p>
                {a.messages.map((m, i) => (
                  <div key={i} className="mt-4 rounded-xl border border-line bg-canvas p-4">
                    <p className="mb-2 text-xs font-semibold text-muted">{date(m.sentAt)}</p>
                    <p className="text-sm whitespace-pre-line">{m.text}</p>
                  </div>
                ))}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
