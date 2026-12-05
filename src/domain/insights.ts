import type { Attempt, CandidateRecord, Challenge, CriterionId, Profile, RoleRequirement } from './types'
import { criterion } from './rubric'

export interface SkillEvidence {
  name: string
  score: number
  /** Attempts that evidence this skill, best score first. */
  sources: { attempt: Attempt; score: number }[]
}

export function skillSummary(attempts: Attempt[]): SkillEvidence[] {
  const map = new Map<string, SkillEvidence['sources']>()
  for (const attempt of attempts)
    for (const s of attempt.evaluation.skills) map.set(s.name, [...(map.get(s.name) ?? []), { attempt, score: s.score }])
  return [...map.entries()]
    .map(([name, sources]) => {
      const sorted = sources.sort((a, b) => b.score - a.score)
      return { name, score: sorted[0].score, sources: sorted }
    })
    .sort((a, b) => b.score - a.score)
}

/** Mean of best demonstrated skill scores. Null until there is evidence. */
export function passportScore(attempts: Attempt[]) {
  const skills = skillSummary(attempts)
  return skills.length ? Math.round(skills.reduce((a, s) => a + s.score, 0) / skills.length) : null
}

/** A skill counts as demonstrated from this score. */
export const DEMONSTRATED = 60

export const band = (score: number) =>
  score >= 80 ? 'Strong evidence' : score >= DEMONSTRATED ? 'Demonstrated' : 'Developing'

export function recommend(challenges: Challenge[], attempts: Attempt[], profile: Profile | null) {
  const done = new Set(attempts.map((a) => a.challengeId))
  const open = challenges.filter((c) => !done.has(c.id))
  const latest = [...attempts].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
  if (latest) {
    const weakest = [...latest.evaluation.criteria].sort((a, b) => a.score - b.score)[0]
    const focus = criterion(weakest.id as CriterionId).label.toLowerCase()
    const next =
      open.find((c) => c.category === latest.category) ??
      open.find((c) => profile?.interests.includes(c.category)) ??
      open[0]
    if (next)
      return {
        challenge: next,
        reason: `Your most recent assessment showed room to grow in ${focus} (${weakest.score}/100). “${next.title}” gives you another chance to practise it.`,
      }
  }
  const first = open.find((c) => profile?.interests.includes(c.category)) ?? open[0] ?? challenges[0]
  return {
    challenge: first,
    reason: profile?.interests.includes(first.category)
      ? `It matches your interest in ${first.category}.`
      : 'A good place to start building evidence.',
  }
}

export const LEARNING: Record<CriterionId, string> = {
  technical: 'Practise reading raw evidence (headers, logs, records) and writing one line on what each item proves.',
  reasoning: 'Try the claim–evidence–meaning pattern: state it, point to the detail, explain why it matters.',
  decision: 'Sketch a simple playbook: contain, investigate, escalate, recover.',
  risk: 'Before acting, list what each option could break or expose.',
  communication: 'Write three-part updates: what happened, why it matters, what happens next.',
}

export function learningTips(attempts: Attempt[]) {
  const latest = [...attempts].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
  if (!latest) return []
  return [...latest.evaluation.criteria]
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .map((c) => ({ title: criterion(c.id).label, tip: LEARNING[c.id] }))
}

export interface Match {
  candidate: CandidateRecord
  rows: { name: string; target: number; score: number | null; source?: Attempt }[]
  covered: number
  met: number
  average: number | null
}

export function matchRole(candidate: CandidateRecord, role: RoleRequirement): Match {
  const skills = skillSummary(candidate.attempts)
  const rows = role.skills.map((req) => {
    const s = skills.find((x) => x.name === req.name)
    return { name: req.name, target: req.target, score: s?.score ?? null, source: s?.sources[0].attempt }
  })
  const scored = rows.filter((r) => r.score !== null)
  return {
    candidate, rows,
    covered: scored.length,
    met: rows.filter((r) => r.score !== null && r.score >= r.target).length,
    average: scored.length ? Math.round(scored.reduce((a, r) => a + r.score!, 0) / scored.length) : null,
  }
}

export function explainMatch(m: Match) {
  const strong = m.rows.filter((r) => r.score !== null && r.score >= r.target)
  const explore = m.rows.filter((r) => r.score === null || r.score < r.target)
  return {
    why: strong.length
      ? `Evidence meets the target for ${strong.map((r) => `${r.name.toLowerCase()} (${r.score}, from “${r.source!.challengeTitle}”)`).join('; ')}.`
      : 'No required skill has reached its target yet in the available evidence.',
    explore: explore.map((r) =>
      r.score === null ? `${r.name}: no assessment evidence yet` : `${r.name}: ${r.score} against a target of ${r.target}`),
  }
}
