import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, CloudCheck, Loader2, Send, Wand2 } from 'lucide-react'
import { Badge, Button, Card, Choice, Dialog, EmptyState, Progress, buttonClass, cx, inputClass } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { MAX_CHARS, MIN_WORDS, RUBRIC } from '../../domain/rubric'
import { wordCount } from '../../domain/text'
import type { Challenge, Responses } from '../../domain/types'
import { evaluate } from '../../services/ai'
import { actions, allChallenges, canPersist, DEMO_SOC_ANSWERS, emptyResponses, useStore } from '../../store/store'
import { SocWorkspace } from './SocWorkspace'

const STEPS = ['Investigate', 'Classify', 'Respond', 'Explain', 'Review'] as const

function requirements(r: Responses) {
  return [
    { step: 0, label: 'Flag at least one piece of evidence', done: r.evidenceIds.length > 0 },
    { step: 1, label: 'Choose a classification', done: !!r.classificationId },
    { step: 1, label: 'Choose a severity', done: !!r.severityId },
    { step: 2, label: 'Choose at least one action', done: r.actionIds.length > 0 },
    { step: 3, label: `Explain your reasoning (${MIN_WORDS.reasoning}+ words)`, done: wordCount(r.reasoning) >= MIN_WORDS.reasoning },
    { step: 3, label: `Write your report (${MIN_WORDS.report}+ words)`, done: wordCount(r.report) >= MIN_WORDS.report },
  ]
}

function WrittenField({ label, value, min, onChange }: { label: string; value: string; min: number; onChange: (v: string) => void }) {
  const n = wordCount(value)
  return (
    <label className="block text-sm font-semibold">
      {label}
      <textarea className={`${inputClass} mt-2 min-h-32 font-normal`} value={value} maxLength={MAX_CHARS} onChange={(e) => onChange(e.target.value)} placeholder="Write in your own words…" />
      <span className={cx('mt-1 flex items-center gap-1 text-xs', n >= min ? 'text-success' : 'font-normal text-muted')}>
        {n >= min ? <CheckCircle2 size={12} aria-hidden /> : <Circle size={12} aria-hidden />} {n} words · at least {min}
      </span>
    </label>
  )
}

function Evaluating({ live }: { live: string }) {
  return (
    <Card className="mx-auto max-w-lg py-12 text-center" role="status" aria-live="polite">
      <Loader2 className="mx-auto mb-4 animate-spin text-primary" size={36} aria-hidden />
      <h1 className="text-xl font-extrabold">Evaluating your investigation…</h1>
      <p className="mt-1 text-sm text-muted">{live}</p>
      <ul className="mx-auto mt-6 w-fit space-y-2 text-left text-sm">
        {['Scoring your selections against the rubric', 'Reading your written reasoning', 'Linking scores to your evidence'].map((s, i) => (
          <motion.li key={s} initial={{ opacity: 0.25 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 * i }} className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-success" aria-hidden /> {s}
          </motion.li>
        ))}
      </ul>
    </Card>
  )
}

export default function Simulation() {
  const { id } = useParams()
  const state = useStore()
  const challenge = allChallenges(state).find((c) => c.id === id)
  if (!challenge)
    return <EmptyState title="Challenge not found" body="It may have been removed by a demo reset."><Link className={buttonClass()} to="/candidate/challenges">Open the library</Link></EmptyState>
  return <Workspace key={`${challenge.id}-${state.demoMode}`} challenge={challenge} />
}

function Workspace({ challenge: c }: { challenge: Challenge }) {
  const state = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const draft = state.drafts[c.id]
  const r = draft?.responses ?? emptyResponses
  const [step, setStep] = useState(draft?.step ?? 0)
  const [confirm, setConfirm] = useState<'submit' | 'clear' | null>(null)
  const [busy, setBusy] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const save = (patch: Partial<Responses>, nextStep = step) => actions.saveDraft(c.id, { ...r, ...patch }, nextStep)
  const go = (n: number) => {
    setStep(n)
    if (draft) actions.saveDraft(c.id, r, n)
    setTimeout(() => heading.current?.focus(), 0)
  }
  const toggle = (key: 'evidenceIds' | 'actionIds', value: string) =>
    save({ [key]: r[key].includes(value) ? r[key].filter((x) => x !== value) : [...r[key], value] })

  const reqs = requirements(r)
  const doneCount = reqs.filter((q) => q.done).length
  const complete = doneCount === reqs.length
  const labels = (ids: string[], from: { id: string; label: string }[]) => from.filter((x) => ids.includes(x.id)).map((x) => x.label)

  const submit = async () => {
    setConfirm(null)
    setBusy(true)
    const [result] = await Promise.all([evaluate(c, r), new Promise((res) => setTimeout(res, 1800))])
    if (!mounted.current) return // Navigated away: the draft stays saved.
    const attemptId = `attempt-${Date.now()}`
    actions.addAttempt({
      id: attemptId, challengeId: c.id, challengeTitle: c.title, category: c.category, difficulty: c.difficulty,
      submittedAt: new Date().toISOString(), responses: r, evaluation: result.evaluation,
    })
    toast(result.notice ?? 'Assessment complete. Evidence added to your passport.')
    navigate(`/candidate/results/${attemptId}`, { replace: true })
  }

  if (busy) return <Evaluating live="This takes a few seconds. Your answers are saved." />

  return (
    <>
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2 text-sm"><Badge tone="lavender">{c.category}</Badge><Badge>{c.difficulty}</Badge><Badge tone="warning">Simulated assessment</Badge></div>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{c.title}</h1>
        <p className="mt-1 text-muted">Your role: {c.role}</p>
      </header>

      <Card className="mb-4 p-4">
        <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm font-semibold">
          <span>{doneCount} of {reqs.length} requirements complete</span>
          <span className="flex items-center gap-1.5 font-normal text-muted" role="status">
            {!canPersist() ? 'Could not save: browser storage is unavailable' : draft ? <><CloudCheck size={16} className="text-success" aria-hidden />Saved automatically</> : 'Answers save automatically'}
          </span>
        </div>
        <Progress value={(doneCount / reqs.length) * 100} label="Assessment progress" />
        <ol className="mt-3 flex gap-1 overflow-x-auto">
          {STEPS.map((s, i) => {
            const stepDone = i < 4 ? reqs.filter((q) => q.step === i).every((q) => q.done) : false
            return (
              <li key={s} className="flex-1">
                <button aria-current={step === i ? 'step' : undefined} onClick={() => go(i)}
                  className={cx('flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold whitespace-nowrap', step === i ? 'bg-lavender text-primary-hover' : 'text-muted hover:bg-canvas')}>
                  {stepDone ? <CheckCircle2 size={15} className="text-success" aria-label="complete" /> : <span aria-hidden>{i + 1}.</span>} {s}
                </button>
              </li>
            )
          })}
        </ol>
      </Card>

      <Card className="mb-4 bg-lavender/50">
        <h2 className="font-bold">Incident context</h2>
        <p className="mt-1 text-sm">{c.scenario}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{c.context.map((x) => <li key={x}>{x}</li>)}</ul>
      </Card>

      {state.demoMode && c.id === 'soc-phishing' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-primary p-3 text-sm">
          <span>Presenter shortcut: fill clearly labelled sample answers, then review and submit.</span>
          <Button variant="secondary" size="sm" onClick={() => { actions.saveDraft(c.id, DEMO_SOC_ANSWERS, 4); setStep(4); toast('Sample answers filled (demo)') }}>
            <Wand2 size={14} aria-hidden /> Fill sample answers
          </Button>
        </div>
      )}

      <h2 ref={heading} tabIndex={-1} className="mb-3 text-lg font-bold outline-none">
        {['Flag the evidence that matters', c.classificationPrompt, c.actionPrompt, 'Explain your thinking', 'Review before you submit'][step]}
      </h2>

      {step === 0 && (c.id === 'soc-phishing'
        ? <SocWorkspace flagged={r.evidenceIds} onToggle={(v) => toggle('evidenceIds', v)} />
        : <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">Evidence</legend>
            {c.evidence.map((e) => <Choice key={e.id} type="checkbox" name="evidence" label={e.label} hint={e.detail} checked={r.evidenceIds.includes(e.id)} onChange={() => toggle('evidenceIds', e.id)} />)}
          </fieldset>)}
      {step === 0 && (
        <Card className="mt-4 p-4" aria-live="polite">
          <h3 className="text-sm font-bold">Your evidence board ({r.evidenceIds.length})</h3>
          {r.evidenceIds.length ? (
            <ul className="mt-2 flex flex-wrap gap-2">{c.evidence.filter((e) => r.evidenceIds.includes(e.id)).map((e) => <li key={e.id}><Badge tone="lavender">{e.label}</Badge></li>)}</ul>
          ) : <p className="mt-1 text-sm text-muted">Nothing flagged yet. Flag anything you would mention to a senior analyst.</p>}
        </Card>
      )}

      {step === 1 && (
        <div className="space-y-6">
          <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">Classification</legend>
            {c.classifications.map((o) => <Choice key={o.id} type="radio" name="classification" label={o.label} hint={o.hint} checked={r.classificationId === o.id} onChange={() => save({ classificationId: o.id })} />)}
          </fieldset>
          <fieldset><legend className="mb-2 text-lg font-bold">{c.severityPrompt}</legend>
            <div className="grid gap-3 sm:grid-cols-4">
              {c.severities.map((o) => <Choice key={o.id} type="radio" name="severity" label={o.label} hint={o.hint} checked={r.severityId === o.id} onChange={() => save({ severityId: o.id })} />)}
            </div>
          </fieldset>
        </div>
      )}

      {step === 2 && (
        <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-2 text-sm text-muted">Select every action you would take. Some options may make things worse.</legend>
          {[...c.actions].sort((a, b) => a.label.localeCompare(b.label)).map((a) => <Choice key={a.id} type="checkbox" name="actions" label={a.label} checked={r.actionIds.includes(a.id)} onChange={() => toggle('actionIds', a.id)} />)}
        </fieldset>
      )}

      {step === 3 && (
        <Card className="space-y-5">
          <WrittenField label={c.reasoningPrompt} value={r.reasoning} min={MIN_WORDS.reasoning} onChange={(v) => save({ reasoning: v })} />
          <WrittenField label={c.reportPrompt} value={r.report} min={MIN_WORDS.report} onChange={(v) => save({ report: v })} />
        </Card>
      )}

      {step === 4 && (
        <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
          <Card>
            <dl className="space-y-4 text-sm">
              {([
                [0, 'Evidence flagged', labels(r.evidenceIds, c.evidence).join(', ')],
                [1, 'Classification', labels([r.classificationId], c.classifications)[0]],
                [1, 'Severity', labels([r.severityId], c.severities)[0]],
                [2, 'Actions', labels(r.actionIds, c.actions).join('; ')],
                [3, 'Reasoning', r.reasoning],
                [3, 'Report', r.report],
              ] as const).map(([target, term, value]) => (
                <div key={term} className="border-b border-line pb-3">
                  <dt className="flex justify-between font-bold">{term}<button className="rounded text-primary-hover underline" onClick={() => go(target)} aria-label={`Edit ${term}`}>Edit</button></dt>
                  <dd className="mt-1 whitespace-pre-wrap">{value || <span className="text-warning">Not answered yet</span>}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card className="h-fit">
            <h3 className="font-bold">How you’ll be assessed</h3>
            <ul className="mt-2 space-y-2 text-sm">{RUBRIC.map((k) => <li key={k.id} className="flex justify-between gap-2"><span>{k.label}</span><strong>{k.weight}%</strong></li>)}</ul>
            <h3 className="mt-5 font-bold">Checklist</h3>
            <ul className="mt-2 space-y-1.5 text-sm">{reqs.map((q) => (
              <li key={q.label} className="flex gap-2">{q.done ? <CheckCircle2 size={16} className="shrink-0 text-success" aria-label="Done" /> : <Circle size={16} className="shrink-0 text-warning" aria-label="Missing" />}{q.label}</li>
            ))}</ul>
          </Card>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" disabled={step === 0} onClick={() => go(step - 1)}><ArrowLeft size={16} aria-hidden /> Back</Button>
        <button className="rounded text-sm text-muted underline disabled:opacity-40" disabled={!draft} onClick={() => setConfirm('clear')}>Clear my answers</button>
        {step < 4
          ? <Button size="lg" onClick={() => go(step + 1)}>Next: {STEPS[step + 1]} <ArrowRight size={16} aria-hidden /></Button>
          : <Button size="lg" disabled={!complete} onClick={() => setConfirm('submit')} aria-describedby="submit-hint"><Send size={16} aria-hidden /> Submit for assessment</Button>}
      </div>
      {step === 4 && !complete && <p id="submit-hint" className="mt-2 text-right text-sm text-warning">Complete the checklist to submit.</p>}

      <Dialog open={confirm === 'submit'} title="Submit your investigation?" onClose={() => setConfirm(null)}>
        <p className="mb-5 text-sm text-muted">You can’t edit this attempt after submitting. You can try the challenge again later.</p>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirm(null)}>Keep reviewing</Button><Button onClick={() => void submit()}>Submit now</Button></div>
      </Dialog>
      <Dialog open={confirm === 'clear'} title="Clear your answers?" onClose={() => setConfirm(null)}>
        <p className="mb-5 text-sm text-muted">All saved answers for this challenge will be removed.</p>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirm(null)}>Keep them</Button>
          <Button variant="danger" onClick={() => { actions.discardDraft(c.id); setConfirm(null); setStep(0) }}>Clear answers</Button></div>
      </Dialog>
    </>
  )
}
