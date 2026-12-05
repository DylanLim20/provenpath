import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Briefcase, FileSearch, GraduationCap, ShieldCheck, Target } from 'lucide-react'
import { BandBadge, Card, Progress, buttonClass, cx } from '../components/ui'
import { SYNTHETIC_CANDIDATES } from '../data/people'
import { skillSummary } from '../domain/insights'

const example = SYNTHETIC_CANDIDATES[1]
const skills = skillSummary(example.attempts).slice(0, 4)

function PassportPreview() {
  const [selected, setSelected] = useState(skills[0].name)
  const skill = skills.find((s) => s.name === selected)!
  const source = skill.sources[0].attempt
  const quote = source.evaluation.criteria.flatMap((c) => c.evidence)[0]
  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <p className="font-bold">{example.name}</p>
          <p className="text-sm text-muted">Sample skill passport · synthetic person</p>
        </div>
        <ShieldCheck className="text-primary" aria-hidden />
      </div>
      <div className="p-6">
        <p className="mb-3 text-sm text-muted">Select a skill to see the evidence behind it.</p>
        <div className="space-y-2">
          {skills.map((s) => (
            <button key={s.name} aria-pressed={s.name === selected} onClick={() => setSelected(s.name)}
              className={cx('w-full rounded-xl border p-3 text-left transition-colors', s.name === selected ? 'border-primary bg-lavender' : 'border-line hover:border-primary')}>
              <span className="mb-2 flex justify-between text-sm font-semibold"><span>{s.name}</span><span>{s.score}</span></span>
              <Progress value={s.score} label={s.name} />
            </button>
          ))}
        </div>
        <motion.div key={selected} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 rounded-xl bg-canvas p-4 text-sm" aria-live="polite">
          <div className="mb-2 flex flex-wrap items-center gap-2"><BandBadge score={skill.score} /><span className="text-muted">{source.challengeTitle} · {source.difficulty}</span></div>
          <p>{quote}</p>
        </motion.div>
      </div>
    </Card>
  )
}

export default function Landing() {
  return (
    <div className="space-y-24 pb-8">
      <section className="grid items-center gap-12 pt-6 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="mb-4 inline-block rounded-full bg-lavender px-3 py-1 text-sm font-semibold text-primary-hover">Prove your skills, not just your qualifications.</p>
          <h1 className="text-4xl leading-tight font-extrabold sm:text-5xl lg:text-6xl">Your potential goes beyond a résumé.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">Demonstrate what you can actually do through AI-powered workplace challenges and build a skill passport backed by evidence.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/onboarding" className={buttonClass('primary', 'lg')}>Start proving your skills <ArrowRight size={18} aria-hidden /></Link>
            <Link to="/employer" className={buttonClass('secondary', 'lg')}>Explore employer demo</Link>
          </div>
          <p className="mt-4 text-sm text-muted">No sign-up needed. This prototype keeps your data in this browser.</p>
        </div>
        <div id="passport" className="scroll-mt-32"><PassportPreview /></div>
      </section>

      <section aria-labelledby="why">
        <h2 id="why" className="max-w-2xl text-3xl font-extrabold">A certificate says you attended. Evidence shows how you think.</h2>
        <p className="mt-3 max-w-2xl text-muted">Many Malaysian students, graduates and career switchers can do the work but have no job history to show it. Small employers rarely have time to design practical tests. SkillProof gives both sides something concrete to discuss.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            [Target, 'Practical, not theoretical', 'Handle a realistic incident, bug, dataset or customer, and make the decisions yourself.'],
            [FileSearch, 'Every score shows its working', 'A published rubric, the method used for each criterion and the evidence behind it.'],
            [ShieldCheck, 'Honest about limits', 'Simulated assessments are labelled. They support human judgement and never auto-reject.'],
          ].map(([Icon, title, body]) => {
            const I = Icon as typeof Target
            return (
              <Card key={title as string}>
                <I className="mb-3 text-primary" aria-hidden />
                <h3 className="font-bold">{title as string}</h3>
                <p className="mt-1 text-sm text-muted">{body as string}</p>
              </Card>
            )
          })}
        </div>
      </section>

      <section id="how" className="scroll-mt-32">
        <h2 className="text-3xl font-extrabold">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ['Take a workplace challenge', 'Choose a career path and investigate a realistic scenario.'],
            ['Get evidence-based feedback', 'See what you demonstrated, what to improve and why.'],
            ['Share your skill passport', 'Show employers the work behind each skill.'],
          ].map(([title, body], i) => (
            <li key={title}>
              <Card className="h-full">
                <span className="mb-4 grid size-9 place-content-center rounded-full bg-lavender font-bold text-primary-hover">{i + 1}</span>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm text-muted">{body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section id="who" className="grid scroll-mt-32 gap-4 md:grid-cols-2">
        <Card>
          <GraduationCap className="mb-3 text-primary" aria-hidden />
          <h2 className="text-xl font-bold">For candidates</h2>
          <p className="mt-2 text-muted">Students, fresh graduates, self-taught builders and career switchers: show practical ability before you have work experience, and learn exactly what to practise next.</p>
          <Link to="/onboarding" className={cx(buttonClass('ghost'), 'mt-4 -ml-4')}>Start as a candidate <ArrowRight size={16} aria-hidden /></Link>
        </Card>
        <Card>
          <Briefcase className="mb-3 text-primary" aria-hidden />
          <h2 className="text-xl font-bold">For employers</h2>
          <p className="mt-2 text-muted">SMEs, startups and graduate teams: compare demonstrated skills against your role, read the underlying work and prepare better interview questions.</p>
          <Link to="/employer" className={cx(buttonClass('ghost'), 'mt-4 -ml-4')}>Open the employer demo <ArrowRight size={16} aria-hidden /></Link>
        </Card>
      </section>
    </div>
  )
}
