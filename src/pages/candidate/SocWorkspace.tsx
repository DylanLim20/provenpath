/* The suspicious-email inspector. Every element can be flagged, relevant or not,
   so the interface never signals the answer. */
import { useState, type ReactNode } from 'react'
import { Flag, Inbox, Mail, MousePointerClick, Paperclip } from 'lucide-react'
import { Badge, Card, cx } from '../../components/ui'
import { SOC_EMAIL as mail } from '../../data/soc'

interface Props { flagged: string[]; onToggle: (id: string) => void }

function Flaggable({ id, name, flagged, onToggle, children }: Props & { id: string; name: string; children: ReactNode }) {
  const on = flagged.includes(id)
  return (
    <div className={cx('flex items-start justify-between gap-3 rounded-lg border p-2.5', on ? 'border-primary bg-lavender' : 'border-dashed border-line hover:border-primary')}>
      <div className="min-w-0 text-sm break-words">{children}</div>
      <button type="button" aria-pressed={on} aria-label={`${on ? 'Remove flag from' : 'Flag'} ${name}`} onClick={() => onToggle(id)}
        className={cx('flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold', on ? 'border-primary bg-primary text-on-primary' : 'border-field bg-surface hover:border-primary')}>
        <Flag size={12} aria-hidden /> {on ? 'Flagged' : 'Flag'}
      </button>
    </div>
  )
}

const TABS = ['Message', 'Headers'] as const

export function SocWorkspace(props: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Message')
  const [inspected, setInspected] = useState(props.flagged.includes('link'))
  return (
    <div className="grid gap-4 lg:grid-cols-[13rem_1fr]">
      <Card className="h-fit p-3">
        <h3 className="mb-2 flex items-center gap-2 px-2 text-sm font-bold"><Inbox size={16} aria-hidden /> Security inbox</h3>
        <ul className="space-y-1 text-xs">
          <li aria-current="true" className="rounded-lg bg-lavender p-2"><strong className="block">Reported: payroll email</strong>Forwarded by Siti · 10:40</li>
          <li className="rounded-lg p-2 text-muted"><strong className="block">Weekly patch summary</strong>Not part of this case</li>
          <li className="rounded-lg p-2 text-muted"><strong className="block">Visitor Wi-Fi request</strong>Not part of this case</li>
        </ul>
      </Card>

      <Card className="min-w-0 p-0">
        <div className="border-b border-line p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2"><Badge tone="warning">Simulation · fictional data</Badge><Badge>Links are disabled</Badge></div>
          <h3 className="flex items-start gap-2 font-bold"><Mail size={18} className="mt-0.5 shrink-0" aria-hidden />{mail.subject}</h3>
        </div>
        <div role="tablist" aria-label="Email views" className="flex gap-1 border-b border-line px-4 pt-2">
          {TABS.map((t) => (
            <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="mail-panel" onClick={() => setTab(t)}
              className={cx('border-b-3 px-3 py-2 text-sm font-semibold', tab === t ? 'border-primary text-primary-hover' : 'border-transparent text-muted hover:text-ink')}>{t}</button>
          ))}
        </div>
        <div role="tabpanel" id="mail-panel" aria-labelledby={`tab-${tab}`} className="space-y-2 p-4">
          {tab === 'Message' ? (
            <>
              <Flaggable {...props} id="domain" name="sender address">From: <strong>{mail.fromName}</strong> &lt;{mail.fromAddress}&gt;</Flaggable>
              <Flaggable {...props} id="replyto" name="reply-to address">Reply-To: {mail.replyTo}</Flaggable>
              <Flaggable {...props} id="recipient" name="recipient address">To: {mail.to}</Flaggable>
              <Flaggable {...props} id="time" name="time received">Received: {mail.date}</Flaggable>
              <hr className="my-3 border-line" />
              <Flaggable {...props} id="greeting" name="greeting">Dear Valued Staff,</Flaggable>
              <Flaggable {...props} id="urgency" name="deadline wording">Our payroll system was updated. You <strong>must verify your bank details before 5:00 PM today</strong> or this month’s salary will be held.</Flaggable>
              <Flaggable {...props} id="link" name="link">
                <p>Verify here: <span className="text-primary-hover underline">{mail.linkText}</span></p>
                <button type="button" onClick={() => setInspected(true)} aria-expanded={inspected} className="mt-1 flex items-center gap-1 rounded text-xs font-semibold underline">
                  <MousePointerClick size={12} aria-hidden /> Inspect link destination
                </button>
                {inspected && <p className="mt-1 rounded bg-ink px-2 py-1 font-mono text-xs break-all text-canvas">Actually opens: {mail.linkTarget}</p>}
              </Flaggable>
              <Flaggable {...props} id="attachment" name="attachment"><span className="flex items-center gap-1.5"><Paperclip size={14} aria-hidden />{mail.attachment} · 14 KB</span></Flaggable>
              <Flaggable {...props} id="signoff" name="sign-off">Regards,<br />Payroll Team</Flaggable>
            </>
          ) : (
            <>
              <pre tabIndex={0} aria-label="Raw email headers" className="overflow-x-auto rounded-xl bg-ink p-4 text-xs leading-6 text-canvas">{mail.headers.join('\n')}</pre>
              <Flaggable {...props} id="auth" name="authentication results">Authentication results: <span className="font-mono">spf=fail · dkim=none · dmarc=fail</span></Flaggable>
              <p className="text-xs text-muted">Hint: SPF, DKIM and DMARC are checks that a sender is allowed to use a domain.</p>
            </>
          )}
        </div>
      </Card>
    </div>
  )
}
