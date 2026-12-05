import { Link, useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, Copy, Download, Info, Printer, Share2 } from 'lucide-react'
import { CriteriaList } from '../../components/passport/CriteriaList'
import { passportHtml } from '../../components/passport/exportHtml'
import { Badge, BandBadge, Button, Card, EmptyState, PageHeader, Progress, ScoreRing, buttonClass } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { passportScore, skillSummary } from '../../domain/insights'
import { useStore, youRecord } from '../../store/store'
import { formatDate } from './Dashboard'

const jump = (id: string) => {
  const el = document.getElementById(id) as HTMLDetailsElement | null
  if (!el) return
  el.open = true
  el.scrollIntoView({ behavior: 'smooth' })
  el.querySelector('summary')?.focus({ preventScroll: true })
}

export default function Passport({ shared }: { shared?: boolean }) {
  const state = useStore()
  const toast = useToast()
  const navigate = useNavigate()
  const you = youRecord(state)
  if (!you)
    return (
      <EmptyState title="Your skill passport is empty" body="Complete a challenge and your evidence will appear here. A shared link only shows data saved in the same browser.">
        <Link to="/candidate/challenge/soc-phishing" className={buttonClass()}>Start the SOC challenge</Link>
      </EmptyState>
    )

  const { profile } = state
  const skills = skillSummary(you.attempts)
  const history = [...you.attempts].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    .map((a, i) => ({ name: `${i + 1}. ${formatDate(a.submittedAt).replace(/ \d{4}$/, '')}`, score: a.evaluation.overall, title: a.challengeTitle }))
  const link = `${window.location.origin}${window.location.pathname}#/passport/share`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast('Link copied. It opens on this browser only.')
    } catch {
      window.prompt('Copy this link (works on this browser only):', link)
    }
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([passportHtml(you, profile, new Date().toLocaleDateString('en-MY'))], { type: 'text/html' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'skillproof-passport.html'
    a.click()
    URL.revokeObjectURL(url)
    toast('Passport file downloaded')
  }

  return (
    <div className="space-y-4">
      <PageHeader eyebrow={shared ? 'Shared view (read only)' : undefined} title={shared ? `${you.name}’s skill passport` : 'Your skill passport'} intro="Each skill links to the assessed work behind it.">
        {shared ? (
          <><Button onClick={() => window.print()}><Printer size={16} aria-hidden /> Print or save as PDF</Button>
            <Link to="/candidate/passport" className={buttonClass('secondary')}>Back to my passport</Link></>
        ) : (
          <><Button onClick={() => navigate('/passport/share')}><Share2 size={16} aria-hidden /> Share passport</Button>
            <Button variant="secondary" onClick={() => void copy()}><Copy size={16} aria-hidden /> Copy profile link</Button>
            <Button variant="secondary" onClick={download}><Download size={16} aria-hidden /> Download HTML</Button>
            <Button variant="secondary" onClick={() => window.print()}><Printer size={16} aria-hidden /> Print</Button></>
        )}
      </PageHeader>

      <Card className="flex flex-col items-center gap-6 bg-gradient-to-br from-lavender to-surface sm:flex-row">
        <ScoreRing score={passportScore(you.attempts)!} label="Skill passport score" />
        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-2xl font-extrabold">{you.name}</h2>
          {profile && <p className="mt-1 text-sm">{profile.level} · Goal: {profile.goal}</p>}
          <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">{profile?.interests.map((i) => <Badge key={i} tone="lavender">{i}</Badge>)}</div>
          <p className="mt-3 text-sm">{you.attempts.length} assessment{you.attempts.length === 1 ? '' : 's'} · {skills.length} skills with evidence</p>
        </div>
      </Card>

      <p className="flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm">
        <Info size={18} className="shrink-0 text-primary" aria-hidden />
        <span><strong>Assessed in a simulation, not independently verified.</strong> This profile is stored in this browser. Identity and authorship have not been checked, and it is not a professional qualification.</span>
      </p>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Demonstrated skills</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {skills.map((s) => (
            <li key={s.name} className="print-break-avoid rounded-xl border border-line p-4">
              <div className="mb-2 flex justify-between font-bold"><span>{s.name}</span><span>{s.score}</span></div>
              <Progress value={s.score} label={s.name} />
              <div className="mt-2"><BandBadge score={s.score} /></div>
              <ul className="mt-2 text-sm">{s.sources.map((src) => (
                <li key={src.attempt.id}><button className="rounded text-left text-primary-hover underline" onClick={() => jump(src.attempt.id)}>Evidence: {src.attempt.challengeTitle} ({src.score})</button></li>
              ))}</ul>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="print-break-avoid">
        <h2 className="text-lg font-bold">Improvement history</h2>
        <p className="mb-3 text-sm text-muted">Overall score for each assessment, oldest first. Different challenges are not directly comparable.</p>
        <div className="h-56" aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={history} margin={{ top: 20, left: -20 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="name" fontSize={12} tickLine={false} />
              <YAxis domain={[0, 100]} fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [v, 'Score']} labelFormatter={(_, p) => p?.[0]?.payload.title ?? ''} />
              <Bar dataKey="score" fill="var(--color-primary)" radius={[6, 6, 0, 0]} maxBarSize={56} isAnimationActive={false}><LabelList dataKey="score" position="top" fontSize={12} /></Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="sr-only"><caption>Assessment history</caption><thead><tr><th>Assessment</th><th>Score</th></tr></thead>
          <tbody>{history.map((h) => <tr key={h.name}><td>{h.title}, {h.name}</td><td>{h.score}</td></tr>)}</tbody></table>
      </Card>

      <h2 className="pt-2 text-lg font-bold">Completed assessments</h2>
      {[...you.attempts].reverse().map((a, i) => (
        <Card key={a.id}>
          <details id={a.id} open={i === 0 || shared}>
            <summary className="font-bold">
              {a.challengeTitle} · {a.evaluation.overall}/100
              <span className="block text-sm font-normal text-muted">{formatDate(a.submittedAt)} · {a.category} · {a.difficulty}{a.sample ? ' · preloaded sample' : ''}</span>
            </summary>
            <div className="mt-4 space-y-5">
              <CriteriaList criteria={a.evaluation.criteria} />
              <div className="rounded-xl bg-canvas p-4 text-sm">
                <p className="font-bold">Candidate’s own report</p>
                <p className="mt-1 whitespace-pre-wrap">{a.responses.report}</p>
              </div>
              {!shared && <Link to={`/candidate/results/${a.id}`} className={`${buttonClass('ghost')} no-print`}>Open full feedback <ArrowRight size={14} aria-hidden /></Link>}
            </div>
          </details>
        </Card>
      ))}
    </div>
  )
}
