import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Sparkles } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Skeleton, buttonClass, inputClass } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { CATEGORIES } from '../../data/challenges'
import { RUBRIC } from '../../domain/rubric'
import type { Category, Challenge, Difficulty } from '../../domain/types'
import { generateChallenge } from '../../services/ai'
import { actions, useStore } from '../../store/store'

export default function Generate() {
  const state = useStore()
  const toast = useToast()
  const [role, setRole] = useState('Junior SOC Analyst Intern')
  const [category, setCategory] = useState<Category>('Cybersecurity')
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner')
  const [industry, setIndustry] = useState('Logistics')
  const [skills, setSkills] = useState('Threat identification, Incident triage, Communication')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ challenge: Challenge; mode: 'live' | 'demo'; notice?: string } | null>(null)
  const skillList = skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4)
  const valid = role.trim() && industry.trim() && skillList.length > 0
  const published = !!result && state.generated.some((c) => c.id === result.challenge.id)

  const run = async () => {
    setBusy(true)
    const out = await generateChallenge({ role: role.trim(), category, difficulty, industry: industry.trim(), skills: skillList })
    await new Promise((r) => setTimeout(r, 600))
    setResult(out)
    setBusy(false)
    toast(out.notice ?? 'Challenge draft ready for your review')
  }

  return (
    <>
      <PageHeader eyebrow="Employer portal" title="Create a workplace challenge" intro="Describe the role. Review the draft before candidates ever see it." />
      <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
        <Card className="h-fit">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) void run() }}>
            <label className="block text-sm font-semibold">Job role<input required maxLength={80} className={`${inputClass} mt-1`} value={role} onChange={(e) => setRole(e.target.value)} /></label>
            <label className="block text-sm font-semibold">Category<select className={`${inputClass} mt-1`} value={category} onChange={(e) => setCategory(e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block text-sm font-semibold">Difficulty<select className={`${inputClass} mt-1`} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>{['Beginner', 'Intermediate', 'Advanced'].map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block text-sm font-semibold">Industry context<input required maxLength={60} className={`${inputClass} mt-1`} value={industry} onChange={(e) => setIndustry(e.target.value)} /></label>
            <label className="block text-sm font-semibold">Target skills <span className="font-normal text-muted">(comma separated, up to 4)</span><input required maxLength={200} className={`${inputClass} mt-1`} value={skills} onChange={(e) => setSkills(e.target.value)} /></label>
            <Button type="submit" className="w-full" disabled={!valid || busy}>
              {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />} {busy ? 'Generating…' : 'Generate draft'}
            </Button>
          </form>
        </Card>

        <div aria-live="polite">
          {busy ? <Skeleton /> : !result ? (
            <Card className="py-16 text-center text-muted">Your draft appears here with its scenario, evidence, tasks, expected outcomes and rubric.</Card>
          ) : (
            <Card>
              <div className="flex flex-wrap gap-2">
                <Badge tone={result.mode === 'live' ? 'lavender' : 'warning'}>{result.mode === 'live' ? 'AI-generated: review carefully' : 'Demo mode: adapted from a hand-written template'}</Badge>
                <Badge>{result.challenge.difficulty}</Badge>
              </div>
              {result.notice && <p className="mt-2 text-sm text-warning">{result.notice}</p>}
              <h2 className="mt-3 text-xl font-extrabold">{result.challenge.title}</h2>
              {result.mode === 'demo' && <p className="text-sm text-muted">The template keeps its own assessed skills ({result.challenge.skills.map((s) => s.name).join(', ')}) and difficulty of content.</p>}
              <h3 className="mt-4 font-bold">Scenario</h3><p className="text-sm">{result.challenge.scenario}</p>
              {([
                ['Evidence', result.challenge.evidence.map((e) => `${e.label}: ${e.detail}`)],
                ['Tasks', result.challenge.tasks],
                ['Expected outcomes', result.challenge.expectedOutcomes],
                ['Evaluation rubric', RUBRIC.map((k) => `${k.label} (${k.weight}%): ${k.description}`)],
              ] as const).map(([title, items]) => (
                <div key={title}><h3 className="mt-4 font-bold">{title}</h3><ul className="list-disc pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul></div>
              ))}
              <div className="mt-6 flex flex-wrap gap-2">
                <Button disabled={published} onClick={() => { actions.addChallenge(result.challenge); toast('Added to the demo challenge library') }}>{published ? 'In the library' : 'Add to challenge library'}</Button>
                {published && <Link className={buttonClass('secondary')} to={`/candidate/challenge/${result.challenge.id}`}>Try it as a candidate</Link>}
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
