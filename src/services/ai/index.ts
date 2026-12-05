/* The only module the UI talks to for AI work. Live calls go to the local
   server route; any failure falls back to the deterministic demo path. */
import { CHALLENGES } from '../../data/challenges'
import { buildEvaluation } from '../../domain/scoring'
import { RUBRIC } from '../../domain/rubric'
import type { Category, Challenge, Difficulty, Evaluation, MessageKind, Responses } from '../../domain/types'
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

export interface MessageInput { kind: MessageKind; candidateName: string; role: string; company: string; note?: string }

const first = (name: string) => name.split(' ')[0] || name

/** Ready-made, kind wording used in demo mode and whenever live AI fails. */
export function templateMessage({ kind, candidateName, role, company, note }: MessageInput): string {
  const hi = `Hi ${first(candidateName)},`
  const extra = note?.trim() ? `\n\n${note.trim()}` : ''
  switch (kind) {
    case 'quick-no':
      return `${hi}\n\nThank you for applying for the ${role} role at ${company}. After reviewing your application, we have decided not to move forward this time.\n\nWe appreciate the time you spent, and we wish you all the best in your search.\n\n${company}`
    case 'reject':
      return `${hi}\n\nThank you for your interest in the ${role} role at ${company} and for the work you shared with us. After careful review, we have decided to continue with other candidates whose experience more closely matches what we need right now.${extra}\n\nThis was not an easy decision. We encourage you to keep building your skill passport, and you are welcome to apply for future roles with us.\n\nKind regards,\n${company}`
    case 'interview':
      return `${hi}\n\nThank you for applying for the ${role} role at ${company}. We were impressed by your application and would like to invite you to an interview.\n\nProposed time: [date and time]\nFormat: [in person / video call]${extra}\n\nPlease reply to confirm, or suggest another time that suits you.\n\nKind regards,\n${company}`
    case 'offer':
      return `${hi}\n\nWe are delighted to offer you the position of ${role} at ${company}.\n\nStart date: [date]\nSalary: [amount] per month${extra}\n\nPlease reply by [date] to accept this offer. We are excited to have you join the team.\n\nKind regards,\n${company}`
    case 'reject-after-interview':
      return `${hi}\n\nThank you for taking the time to interview for the ${role} role at ${company}. We enjoyed speaking with you. After careful consideration, we have decided to offer the role to another candidate.${extra}\n\nWe would be glad to see you apply again in the future, and we wish you every success.\n\nKind regards,\n${company}`
    case 'hired':
      return `${hi}\n\nWelcome to ${company}! We are glad you accepted the ${role} role. We will be in touch with your first-day details soon.\n\n${company}`
  }
}

export async function draftMessage(input: MessageInput): Promise<{ text: string; mode: 'live' | 'demo'; notice?: string }> {
  const status = await aiStatus()
  if (status.live) {
    try {
      const raw = (await post('/api/ai/message', input)) as { text?: unknown }
      if (typeof raw?.text === 'string' && raw.text.trim().length > 20) return { text: raw.text.trim().slice(0, 2000), mode: 'live' }
      throw new Error('Invalid reply')
    } catch {
      return { text: templateMessage(input), mode: 'demo', notice: 'Live AI was unavailable, so a template was used.' }
    }
  }
  return { text: templateMessage(input), mode: 'demo' }
}
