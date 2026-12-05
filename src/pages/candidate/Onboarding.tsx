import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { Button, Card, Choice, Progress, inputClass } from '../../components/ui'
import { useToast } from '../../components/ui/Toast'
import { CATEGORIES } from '../../data/challenges'
import type { CareerGoal, Category, Difficulty, StudyLevel } from '../../domain/types'
import { actions, useStore } from '../../store/store'

const INTEREST_HINTS: Record<Category, string> = {
  'Cybersecurity': 'Investigate threats and protect systems', 'Software Engineering': 'Build and fix applications',
  'Data Analytics': 'Turn numbers into decisions', 'UI/UX Design': 'Make products easier to use',
  'Digital Marketing': 'Reach and grow an audience', 'Customer Support': 'Solve people’s problems well',
}
const LEVELS: [Difficulty, string][] = [['Beginner', 'New to the field or just starting'], ['Intermediate', 'Some projects, coursework or practice'], ['Advanced', 'Comfortable handling tasks on your own']]
const GOALS: [CareerGoal, string][] = [['Internship', 'Find a placement to learn on the job'], ['First full-time job', 'Land your first permanent role'], ['Career transition', 'Move into a new field'], ['Personal development', 'Grow your skills at your own pace']]
const STUDY: [StudyLevel, string][] = [['Diploma', 'Studying for a diploma'], ['Degree', 'Studying for a degree'], ['Graduated', 'Finished studying'], ['Not studying', 'Working or self-taught']]
const CHEERS = ['Great start. Pick as many as interest you.', 'Nice. Every level has something to prove.', 'Employers can see when you graduate.', 'Almost there. One last choice.']

export default function Onboarding() {
  const { profile } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [name, setName] = useState(profile?.name ?? '')
  const [interests, setInterests] = useState<Category[]>(profile?.interests ?? [])
  const [level, setLevel] = useState<Difficulty | null>(profile?.level ?? null)
  const [goal, setGoal] = useState<CareerGoal | null>(profile?.goal ?? null)
  const [study, setStudy] = useState<StudyLevel | null>(profile?.study?.level ?? null)
  const [field, setField] = useState(profile?.study?.field ?? '')
  const [gradMonth, setGradMonth] = useState(profile?.study?.gradMonth ?? '')
  const ready = [interests.length > 0, level !== null, study !== null && /^\d{4}-\d{2}$/.test(gradMonth), goal !== null][step]
  const need = ['Choose at least one interest to continue.', 'Choose your experience level to continue.', 'Choose your study level and month.', 'Choose a goal to finish.'][step]

  const next = () => {
    if (step < 3) return setStep(step + 1)
    actions.saveProfile({ name: name.trim().slice(0, 40) || 'Demo candidate', interests, level: level!, goal: goal!, study: { level: study!, field: field.trim().slice(0, 60), gradMonth } })
    toast('Profile saved. Your first challenge is ready.')
    navigate('/candidate')
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-2 text-sm font-semibold text-primary-hover" aria-live="polite">Step {step + 1} of 4</p>
      <Progress value={((step + (ready ? 1 : 0)) / 4) * 100} label="Onboarding progress" />
      <Card className="mt-6">
        <form onSubmit={(e) => { e.preventDefault(); if (ready) next() }}>
          <h1 className="text-2xl font-extrabold">{['What would you like to do?', 'How experienced are you?', 'Where are you studying?', 'What are you working towards?'][step]}</h1>
          <p className="mt-1 mb-5 flex items-center gap-2 text-sm text-muted"><Sparkles size={14} className="text-primary" aria-hidden />{CHEERS[step]}</p>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">{['Career interests', 'Experience level', 'Studies', 'Career goal'][step]}</legend>
            {step === 0 && CATEGORIES.map((c) => (
              <Choice key={c} type="checkbox" name="interest" label={c} hint={INTEREST_HINTS[c]} checked={interests.includes(c)}
                onChange={() => setInterests((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} />
            ))}
            {step === 1 && LEVELS.map(([v, hint]) => <Choice key={v} type="radio" name="level" label={v} hint={hint} checked={level === v} onChange={() => setLevel(v)} />)}
            {step === 2 && STUDY.map(([v, hint]) => <Choice key={v} type="radio" name="study" label={v} hint={hint} checked={study === v} onChange={() => setStudy(v)} />)}
            {step === 3 && GOALS.map(([v, hint]) => <Choice key={v} type="radio" name="goal" label={v} hint={hint} checked={goal === v} onChange={() => setGoal(v)} />)}
          </fieldset>
          {step === 2 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Course or field
                <input className={`${inputClass} mt-1`} value={field} maxLength={60} onChange={(e) => setField(e.target.value)} autoComplete="off" />
              </label>
              <label className="block text-sm font-semibold">
                {study === 'Graduated' || study === 'Not studying' ? 'Graduated in' : 'Expected graduation'}
                <input type="month" className={`${inputClass} mt-1`} value={gradMonth} onChange={(e) => setGradMonth(e.target.value)} />
              </label>
            </div>
          )}
          {step === 3 && (
            <label className="mt-5 block text-sm font-semibold">
              Display name <span className="font-normal text-muted">(optional, a nickname is fine)</span>
              <input className={`${inputClass} mt-1`} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aina" autoComplete="off" />
            </label>
          )}
          <div className="mt-6 flex items-center justify-between gap-3">
            <Button variant="secondary" onClick={() => (step ? setStep(step - 1) : navigate('/'))}><ArrowLeft size={16} aria-hidden /> Back</Button>
            <p className="hidden text-right text-sm text-muted sm:block" id="need">{ready ? '' : need}</p>
            <Button type="submit" disabled={!ready} aria-describedby="need">{step < 3 ? 'Next' : 'Go to my dashboard'} <ArrowRight size={16} aria-hidden /></Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
