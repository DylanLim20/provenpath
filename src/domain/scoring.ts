import { RUBRIC } from './rubric'
import { clampScore, looksLikeInjection, sentences, wordCount, words } from './text'
import type { Challenge, CriterionResult, CriterionId, Evaluation, Responses } from './types'

const list = (xs: string[]) => (xs.length ? xs.join(', ') : 'none')

/* ---------- Rule-based criteria: objective, reproducible ---------- */

function technical(c: Challenge, r: Responses): CriterionResult {
  const relevant = c.evidence.filter((e) => e.relevant)
  const picked = c.evidence.filter((e) => r.evidenceIds.includes(e.id))
  const hits = picked.filter((e) => e.relevant)
  const noise = picked.length - hits.length
  const recall = relevant.length ? hits.length / relevant.length : 0
  const precision = picked.length ? hits.length / picked.length : 0
  return {
    id: 'technical',
    method: 'rules',
    score: clampScore(100 * (0.7 * recall + 0.3 * precision)),
    explanation: `Flagged ${hits.length} of ${relevant.length} meaningful indicators${noise ? `, plus ${noise} item(s) that were not warning signs` : ''}.`,
    evidence: hits.map((e) => `Flagged “${e.label}”: ${e.why}`),
  }
}

function decision(c: Challenge, r: Responses): CriterionResult {
  const cls = c.classifications.find((o) => o.id === r.classificationId)
  const core = c.actions.filter((a) => a.kind === 'core')
  const chosenCore = core.filter((a) => r.actionIds.includes(a.id))
  const harmful = c.actions.filter((a) => a.kind === 'harmful' && r.actionIds.includes(a.id))
  const score = 40 * (cls?.credit ?? 0) + 60 * (core.length ? chosenCore.length / core.length : 0) - 20 * harmful.length
  return {
    id: 'decision',
    method: 'rules',
    score: clampScore(score),
    explanation: `Chose ${chosenCore.length} of ${core.length} expected actions.`,
    evidence: [
      `Classification chosen: “${cls?.label ?? 'none'}”`,
      `Expected actions chosen: ${list(chosenCore.map((a) => a.label))}`,
    ],
  }
}

function risk(c: Challenge, r: Responses): CriterionResult {
  const sev = c.severities.find((o) => o.id === r.severityId)
  const harmful = c.actions.filter((a) => a.kind === 'harmful' && r.actionIds.includes(a.id))
  const core = c.actions.filter((a) => a.kind === 'core')
  const coverage = core.length ? core.filter((a) => r.actionIds.includes(a.id)).length / core.length : 0
  const safe = harmful.length ? Math.max(0, 1 - harmful.length * 0.6) : r.actionIds.length ? 1 : 0
  return {
    id: 'risk',
    method: 'rules',
    score: clampScore(35 * (sev?.credit ?? 0) + 35 * safe + 30 * coverage),
    explanation: harmful.length
      ? `${harmful.length} chosen action(s) would add risk.`
      : 'No chosen action would add risk.',
    evidence: [
      `Severity chosen: “${sev?.label ?? 'none'}”`,
      ...harmful.map((a) => `Risky choice “${a.label}”: ${a.why}`),
    ],
  }
}

/* ---------- Demo-mode text analysis: transparent keyword and structure rules ---------- */

export function matchConcepts(c: Challenge, text: string) {
  const parts = sentences(text)
  return c.concepts.map((concept) => {
    const re = new RegExp(concept.patterns.join('|'), 'i')
    return { concept, quote: parts.find((s) => re.test(s)) }
  })
}

const LINKING = /\b(because|since|which|therefore|so that|indicat|suggest|shows?|means|as the|this is)\w*/i
/** 0.5 for text that repeats itself or is a bare list of keywords rather than sentences, else 1. */
const FUNCTION_WORDS = new Set('the a an and or but is are was were be to of in on for with it this that so we i they she he has have not as at by from if may can will should because which'.split(' '))
const quality = (s: string) => {
  const w = words(s.toLowerCase()).map((x) => x.replace(/[^a-z']/g, ''))
  if (!w.length) return 1
  const repetitive = new Set(w).size / w.length < 0.45
  const keywordList = w.filter((x) => FUNCTION_WORDS.has(x)).length / w.length < 0.15
  return repetitive || keywordList ? 0.5 : 1
}

function demoReasoning(c: Challenge, r: Responses): CriterionResult {
  const matches = matchConcepts(c, `${r.reasoning}\n${r.report}`)
  const found = matches.filter((m) => m.quote)
  const target = Math.max(3, Math.ceil(c.concepts.length * 0.75))
  const coverage = Math.min(1, found.length / target)
  const linked = LINKING.test(r.reasoning) ? 1 : 0
  const depth = Math.min(1, wordCount(r.reasoning) / 55)
  return {
    id: 'reasoning',
    method: 'demo-text',
    score: clampScore(100 * (0.65 * coverage + 0.2 * linked + 0.15 * depth) * quality(r.reasoning)),
    explanation: found.length
      ? `Your writing refers to ${found.length} of ${c.concepts.length} scenario points: ${list(found.map((m) => m.concept.label.toLowerCase()))}.`
      : 'Your writing does not yet refer to specific details from the scenario.',
    evidence: [...new Set(found.map((m) => m.quote!))].slice(0, 3).map((q) => `You wrote: “${q}”`),
  }
}

function demoCommunication(r: Responses): CriterionResult {
  const parts = sentences(r.report)
  const n = wordCount(r.report)
  const length = n < 15 ? n / 30 : n <= 140 ? Math.min(1, n / 40) : 0.8
  const structure = Math.min(1, parts.length / 3)
  const nextStep = /\b(recommend|next|should|action|escalat|will|plan|need|block|reset|fix|follow[- ]?up|offer)\w*/i.test(r.report)
  return {
    id: 'communication',
    method: 'demo-text',
    score: clampScore(100 * (0.45 * length + 0.3 * structure + 0.25 * (nextStep ? 1 : 0)) * quality(r.report)),
    explanation: `Report has ${n} words in ${parts.length} sentence(s)${nextStep ? ' and states a next step' : '; it does not state a clear next step'}.`,
    evidence: parts.slice(0, 1).map((q) => `Report opens: “${q}”`),
  }
}

/* ---------- Assembly ---------- */

export function overallScore(criteria: CriterionResult[]) {
  return clampScore(RUBRIC.reduce((sum, k) => sum + (criteria.find((c) => c.id === k.id)?.score ?? 0) * k.weight, 0) / 100)
}

export function skillScores(c: Challenge, criteria: CriterionResult[]) {
  return c.skills.map((skill) => {
    const weights = skill.criteria.map((id) => RUBRIC.find((k) => k.id === id)!.weight)
    const total = weights.reduce((a, b) => a + b, 0)
    const sum = skill.criteria.reduce((a, id, i) => a + (criteria.find((x) => x.id === id)?.score ?? 0) * weights[i], 0)
    return { name: skill.name, score: clampScore(sum / total) }
  })
}

const STRENGTH: Record<CriterionId, string> = {
  technical: 'You separated real warning signs from background detail.',
  reasoning: 'You backed your conclusion with details from the scenario.',
  decision: 'Your classification and actions fit the situation.',
  risk: 'You judged the risk sensibly and avoided unsafe steps.',
  communication: 'Your report is clear enough for a colleague to act on.',
}
const IMPROVE: Record<CriterionId, string> = {
  technical: 'Check each item for what it proves before flagging it.',
  reasoning: 'Name the specific evidence and say what it tells you, using “because”.',
  decision: 'Walk through containment, investigation and escalation before choosing actions.',
  risk: 'Ask what could go wrong if each action is taken, or skipped.',
  communication: 'Structure the report as what happened, why it matters and what to do next.',
}

export function buildEvaluation(
  c: Challenge,
  r: Responses,
  written?: { reasoning: CriterionResult; communication: CriterionResult; limitations: string[] },
): Evaluation {
  const criteria = [
    technical(c, r),
    written?.reasoning ?? demoReasoning(c, r),
    decision(c, r),
    risk(c, r),
    written?.communication ?? demoCommunication(r),
  ]
  const missedCore = c.actions.filter((a) => a.kind === 'core' && !r.actionIds.includes(a.id))
  const missedSignals = c.evidence.filter((e) => e.relevant && !r.evidenceIds.includes(e.id))
  const ranked = [...criteria].sort((a, b) => b.score - a.score)
  const strengths = ranked.filter((x) => x.score >= 70).slice(0, 3).map((x) => STRENGTH[x.id])
  if (!strengths.length) strengths.push('You completed a full investigation and committed to a decision. That is the starting point.')
  const improvements = [
    ...ranked.reverse().filter((x) => x.score < 80).slice(0, 2).map((x) => IMPROVE[x.id]),
    ...missedCore.slice(0, 2).map((a) => `Consider “${a.label}”: ${a.why}`),
    ...missedSignals.slice(0, 2).map((e) => `Look again at “${e.label}”: ${e.why}`),
  ]
  const limitations = [
    written
      ? 'Written answers were assessed by a language model, which can be wrong. Selections were scored by fixed rules.'
      : 'Demo mode: written answers were scored by transparent keyword and structure rules, not by a language model.',
    'This reflects one simulated scenario. It is not a professional certification or a guarantee of job readiness.',
    ...(written?.limitations ?? []),
  ]
  if (looksLikeInjection(`${r.reasoning} ${r.report}`)) {
    limitations.push('Your text contains wording that looks like instructions to the scorer. It was treated as ordinary answer text. Reviewers should read the original response.')
  }
  return {
    overall: overallScore(criteria),
    criteria,
    skills: skillScores(c, criteria),
    strengths,
    improvements,
    limitations,
    mode: written ? 'live' : 'demo',
  }
}
