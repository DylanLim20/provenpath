import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Card, Choice, EmptyState, PageHeader, buttonClass, inputClass } from '../../components/ui'
import { ROLES } from '../../data/people'
import { explainMatch, matchRole } from '../../domain/insights'
import { actions, useStore } from '../../store/store'
import { useBlind } from './blind'
import { displayName, useCandidates } from './shared'

const COLOURS = ['var(--color-primary)', 'var(--color-success)', 'var(--color-warning)']
const DASHES = ['0', '6 3', '2 3']

export default function Compare() {
  const state = useStore()
  const candidates = useCandidates()
  const [blind] = useBlind()
  const [roleId, setRoleId] = useState(ROLES[0].id)
  const role = ROLES.find((r) => r.id === roleId)!
  const picked = state.compare.map((id) => candidates.find((c) => c.id === id)).filter((c) => !!c)
  const matches = picked.map((c) => ({ ...matchRole(c, role), name: displayName(c, candidates, blind) }))
  const data = role.skills.map((s, i) => ({ skill: s.name, ...Object.fromEntries(matches.map((m) => [m.name, m.rows[i].score ?? 0])) }))

  return (
    <>
      <PageHeader eyebrow="Employer portal" title="Compare candidates" intro="Up to three, side by side, on the skills your role needs.">
        <label className="text-sm font-semibold">Job role
          <select className={`${inputClass} mt-1`} value={roleId} onChange={(e) => setRoleId(e.target.value)}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select>
        </label>
      </PageHeader>

      <Card className="mb-4">
        <fieldset>
          <legend className="mb-3 font-bold">Choose candidates ({picked.length} of 3)</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {candidates.map((c) => {
              const on = state.compare.includes(c.id)
              return <Choice key={c.id} type="checkbox" name="compare" label={displayName(c, candidates, blind)} hint={c.isYou ? 'From this demo' : 'Synthetic'} checked={on} disabled={!on && picked.length >= 3} onChange={() => actions.toggleCompare(c.id)} />
            })}
          </div>
        </fieldset>
      </Card>

      {matches.length < 2 ? (
        <EmptyState title="Choose at least two candidates" body="Tick two or three names above to see them side by side."><Link to="/employer" className={buttonClass('secondary')}>Browse candidates</Link></EmptyState>
      ) : (
        <div className="space-y-4">
          <Card>
            <h2 className="font-bold">Skill comparison</h2>
            <p className="text-sm text-muted">No evidence is drawn as zero in the chart. The table below says so in words.</p>
            <div className="h-80" role="img" aria-label="Radar chart of required skill scores. The same values are in the table that follows.">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={data} outerRadius="68%">
                  <PolarGrid stroke="var(--color-line)" />
                  <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: 'var(--color-ink)' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  {matches.map((m, i) => <Radar key={m.candidate.id} name={m.name} dataKey={m.name} stroke={COLOURS[i]} fill={COLOURS[i]} fillOpacity={0.08} strokeWidth={2.5} strokeDasharray={DASHES[i]} isAnimationActive={false} />)}
                  <Tooltip /><Legend />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Skill scores table">
              <table className="w-full min-w-lg text-left text-sm">
                <thead><tr className="border-b border-line"><th scope="col" className="py-2">Required skill</th>{matches.map((m) => <th scope="col" key={m.candidate.id} className="py-2">{m.name}</th>)}</tr></thead>
                <tbody>
                  {role.skills.map((s, i) => (
                    <tr key={s.name} className="border-b border-line align-top">
                      <th scope="row" className="py-3 font-semibold">{s.name}<span className="block text-xs font-normal text-muted">target {s.target}</span></th>
                      {matches.map((m) => {
                        const row = m.rows[i]
                        return (
                          <td key={m.candidate.id} className="py-3 pr-3">
                            {row.score === null ? <span className="text-muted">No evidence yet</span> : (
                              <><strong>{row.score}</strong> <span className={row.score >= s.target ? 'text-success' : 'text-warning'}>{row.score >= s.target ? '✓ meets' : '△ below'}</span>
                                <span className="block text-xs text-muted">{row.source!.challengeTitle} · {row.source!.difficulty}</span></>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))' }}>
            {matches.map((m) => {
              const { why, explore } = explainMatch(m)
              const best = [...m.candidate.attempts].sort((a, b) => b.evaluation.overall - a.evaluation.overall)[0]
              const quote = best.evaluation.criteria.find((c) => c.id === 'reasoning')?.evidence[0] ?? best.evaluation.criteria[0].evidence[0]
              return (
                <Card key={m.candidate.id}>
                  <h2 className="font-bold">{m.name}</h2>
                  <h3 className="mt-3 text-sm font-bold">Why they relate to this role</h3>
                  <p className="text-sm">{why}</p>
                  <h3 className="mt-3 text-sm font-bold">Evidence sample</h3>
                  <p className="text-sm text-muted">{quote ?? 'No quotable evidence.'}</p>
                  <h3 className="mt-3 text-sm font-bold">Completed assessments</h3>
                  <ul className="text-sm">{m.candidate.attempts.map((a) => <li key={a.id}>{a.challengeTitle} · {a.difficulty} · {a.evaluation.overall}</li>)}</ul>
                  <h3 className="mt-3 text-sm font-bold">Evaluate further</h3>
                  {explore.length ? <ul className="list-disc pl-5 text-sm">{explore.map((e) => <li key={e}>{e}</li>)}</ul> : <p className="text-sm">Check how these skills transfer to your own tools and processes.</p>}
                  <Link to={`/employer/candidates/${m.candidate.id}?role=${role.id}`} className={`${buttonClass('secondary', 'sm')} mt-4`}>View full evidence</Link>
                </Card>
              )
            })}
          </div>
          <p className="text-sm text-muted">Scores come from short simulations at different difficulty levels. Treat them as conversation starters, not hiring decisions.</p>
        </div>
      )}
    </>
  )
}
