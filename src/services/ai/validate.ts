/* Everything a model returns is untrusted until it passes these checks. */
import type { ActionOption, Category, Challenge, CriterionResult, Difficulty } from '../../domain/types'

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, max = 600) => {
  if (typeof v !== 'string' || !v.trim()) throw new Error('Expected text')
  return v.trim().slice(0, max)
}
const strList = (v: unknown, max = 6) => (Array.isArray(v) ? v.slice(0, max).map((x) => str(x)) : [])
const score = (v: unknown) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) throw new Error('Score out of bounds')
  return Math.round(v)
}
const normalise = (s: string) => s.toLowerCase().replace(/[“”"']/g, '').replace(/\s+/g, ' ').trim()

export function validateWritten(raw: unknown, candidateText: string) {
  if (!isObj(raw)) throw new Error('Response was not an object')
  const source = normalise(candidateText)
  const make = (id: 'reasoning' | 'communication'): CriterionResult => {
    const part = raw[id]
    if (!isObj(part)) throw new Error(`Missing ${id}`)
    // Keep only quotes that really appear in what the candidate wrote.
    const quotes = strList(part.quotes, 3).filter((q) => source.includes(normalise(q)))
    return {
      id, method: 'ai', score: score(part.score), explanation: str(part.explanation),
      evidence: quotes.map((q) => `You wrote: “${q}”`),
    }
  }
  return {
    reasoning: make('reasoning'),
    communication: make('communication'),
    limitations: strList(raw.limitations, 3),
  }
}

export function validateChallenge(raw: unknown, meta: { id: string; category: Category; difficulty: Difficulty }): Challenge {
  if (!isObj(raw)) throw new Error('Response was not an object')
  const items = (v: unknown, min: number) => {
    if (!Array.isArray(v) || v.length < min || v.length > 12 || !v.every(isObj)) throw new Error('Bad list')
    return v as Record<string, unknown>[]
  }
  const evidence = items(raw.evidence, 3).map((e, i) => ({
    id: `e${i}`, label: str(e.label, 80), detail: str(e.detail, 200), relevant: e.relevant === true, why: str(e.why, 200),
  }))
  const classifications = items(raw.classifications, 2).map((o, i) => ({ id: `c${i}`, label: str(o.label, 120), credit: o.correct === true ? 1 : 0 }))
  const actions = items(raw.actions, 4).map((a, i) => {
    const kind = a.kind
    if (kind !== 'core' && kind !== 'helpful' && kind !== 'harmful') throw new Error('Bad action kind')
    return { id: `a${i}`, label: str(a.label, 120), kind: kind as ActionOption['kind'], why: str(a.why, 200) }
  })
  if (!evidence.some((e) => e.relevant) || !classifications.some((c) => c.credit) || !actions.some((a) => a.kind === 'core'))
    throw new Error('Challenge has no correct path')
  const skills = strList(raw.skills, 4)
  if (!skills.length) throw new Error('No skills')
  const criteria = [['technical'], ['decision', 'risk'], ['reasoning'], ['communication']] as const
  const concepts = items(raw.concepts, 2).map((c, i) => ({
    id: `k${i}`, label: str(c.label, 80),
    // Escape model-provided keywords so they can never act as regular expressions.
    patterns: strList(c.keywords).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
  })).filter((c) => c.patterns.length)
  return {
    id: meta.id, category: meta.category, difficulty: meta.difficulty, minutes: 10, generated: true,
    title: str(raw.title, 90), summary: str(raw.summary, 220), role: str(raw.role, 80), scenario: str(raw.scenario),
    context: strList(raw.context), tasks: strList(raw.tasks), expectedOutcomes: strList(raw.expectedOutcomes),
    evidence, classificationPrompt: 'What is your assessment of the situation?', classifications,
    severityPrompt: 'How severe or urgent is it?',
    severities: [{ id: 'low', label: 'Low', credit: 0 }, { id: 'medium', label: 'Medium', credit: 0.6 }, { id: 'high', label: 'High', credit: 1 }],
    actionPrompt: 'Which actions will you take?', actions,
    reasoningPrompt: 'Why did you reach this decision? Refer to the evidence.', reportPrompt: 'Write a short report for your supervisor.',
    concepts, skills: skills.map((name, i) => ({ name, criteria: [...criteria[i % criteria.length]] })),
  }
}
