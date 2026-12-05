/* The only module the UI talks to for AI work. Live calls go to the local
   server route; any failure falls back to the deterministic demo path. */
import { CHALLENGES } from '../../data/challenges'
import { buildEvaluation } from '../../domain/scoring'
import { RUBRIC } from '../../domain/rubric'
import type { Category, Challenge, Difficulty, Evaluation, Responses } from '../../domain/types'
import { validateChallenge, validateWritten } from './validate'

export interface AiStatus { live: boolean; provider?: string; model?: string }

export async function aiStatus(): Promise<AiStatus> {
  try {
    const res = await fetch('/api/ai/status')
    const data = await res.json()
    return data?.live === true ? { live: true, provider: String(data.provider), model: String(data.model) } : { live: false }
  } catch {
    return { live: false }
  }
}

async function post(path: string, body: unknown) {
  const res = await fetch(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  })
  if (!res.ok) throw new Error(`AI request failed (${res.status})`)
  return res.json() as Promise<unknown>
}

export async function evaluate(c: Challenge, r: Responses): Promise<{ evaluation: Evaluation; notice?: string }> {
  const status = await aiStatus()
  if (!status.live) return { evaluation: buildEvaluation(c, r) }
  try {
    const raw = await post('/api/ai/evaluate', {
      scenario: { title: c.title, scenario: c.scenario, context: c.context, evidence: c.evidence.map((e) => ({ label: e.label, detail: e.detail, relevant: e.relevant })) },
      rubric: RUBRIC.filter((k) => k.id === 'reasoning' || k.id === 'communication'),
      answers: { reasoning: r.reasoning, report: r.report },
    })
    return { evaluation: buildEvaluation(c, r, validateWritten(raw, `${r.reasoning}\n${r.report}`)) }
  } catch {
    return { evaluation: buildEvaluation(c, r), notice: 'Live AI was unavailable, so demo-mode scoring was used.' }
  }
}

export interface GenerateInput { role: string; difficulty: Difficulty; skills: string[]; industry: string; category: Category }

export async function generateChallenge(input: GenerateInput): Promise<{ challenge: Challenge; mode: 'live' | 'demo'; notice?: string }> {
  const meta = { id: `gen-${Date.now()}`, category: input.category, difficulty: input.difficulty }
  const status = await aiStatus()
  let notice: string | undefined
  if (status.live) {
    try {
      return { challenge: validateChallenge(await post('/api/ai/generate', input), meta), mode: 'live' }
    } catch {
      notice = 'Live AI was unavailable or returned an invalid scenario, so a template was used.'
    }
  }
  return { challenge: templateChallenge(input, meta), mode: 'demo', notice }
}

/** Demo-mode generation: adapts a hand-written scenario to the requested role and industry. */
export function templateChallenge(input: GenerateInput, meta: { id: string; category: Category; difficulty: Difficulty }): Challenge {
  const base = CHALLENGES.find((c) => c.category === input.category)!
  return {
    ...base, ...meta, generated: true,
    role: input.role,
    title: `${base.title} (${input.industry})`,
    scenario: `Industry context: ${input.industry}. You are joining as a ${input.role}. ${base.scenario}`,
    expectedOutcomes: [...base.expectedOutcomes, ...input.skills.map((s) => `Shows ${s.toLowerCase()}`)],
  }
}
