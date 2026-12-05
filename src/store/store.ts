import { useSyncExternalStore } from 'react'
import { CHALLENGES } from '../data/challenges'
import { DEMO_SOC_ANSWERS, sampleAttempt, seedApplications } from '../data/people'
import type { Application, Attempt, CandidateRecord, Challenge, Message, Profile, Responses, Stage } from '../domain/types'

export interface Draft { responses: Responses; step: number; savedAt: string }

export interface State {
  profile: Profile | null
  attempts: Attempt[]
  drafts: Record<string, Draft>
  generated: Challenge[]
  shortlist: string[]
  compare: string[]
  demoMode: boolean
  applications: Application[]
  /** Chosen career roadmap id. */
  roadmap: string | null
  /** Roadmap steps the candidate ticked by hand (learn and build steps). */
  roadmapDone: string[]
}

const KEY = 'provenpath:v1'
export const emptyResponses: Responses = { evidenceIds: [], classificationId: '', severityId: '', actionIds: [], reasoning: '', report: '' }

const fresh = (): State => ({ profile: null, attempts: [], drafts: {}, generated: [], shortlist: [], compare: [], demoMode: false, applications: seedApplications(), roadmap: null, roadmapDone: [] })

/** Preloaded, clearly labelled sample data for the presentation. */
export const demoState = (): State => ({
  ...fresh(),
  demoMode: true,
  profile: { name: 'Aina Demo', interests: ['Cybersecurity', 'Customer Support'], level: 'Beginner', goal: 'Internship', study: { level: 'Diploma', field: 'Computer Science', gradMonth: '2027-06' } },
  applications: [
    { id: 'app-you', candidateId: 'you', candidateName: 'Aina Demo', roleId: 'soc-intern', appliedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(), stage: 'new', messages: [] },
    ...seedApplications(),
  ],
  attempts: [
    sampleAttempt('you', 'cs-unhappy', '2026-11-12', {
      evidenceIds: ['deadline', 'label', 'caps'], classificationId: 'ours', severityId: 'high', actionIds: ['apol', 'offer'],
      reasoning: 'The postcode on our label was wrong so we should apologise and offer a refund because the customer has an event.',
      report: 'Sorry for the delay. We can refund you or send it again by express.',
    }),
  ],
})

export { DEMO_SOC_ANSWERS }

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const data = JSON.parse(raw)
    // Ignore anything that does not look like our own saved shape.
    if (!data || !Array.isArray(data.attempts) || typeof data.drafts !== 'object') return fresh()
    return { ...fresh(), ...data }
  } catch {
    return fresh()
  }
}

let state: State = typeof localStorage === 'undefined' ? fresh() : load()
let storageOk = true
const listeners = new Set<() => void>()

export function setState(update: (s: State) => Partial<State>) {
  state = { ...state, ...update(state) }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    storageOk = true
  } catch {
    storageOk = false
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))
export const useStore = () => useSyncExternalStore(subscribe, () => state)
export const canPersist = () => storageOk

if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    state = load()
    listeners.forEach((l) => l())
  })

export const actions = {
  startDemo: () => setState(() => demoState()),
  reset: () => setState(() => fresh()),
  saveProfile: (profile: Profile) => setState(() => ({ profile })),
  saveDraft: (id: string, responses: Responses, step: number) =>
    setState((s) => ({ drafts: { ...s.drafts, [id]: { responses, step, savedAt: new Date().toISOString() } } })),
  discardDraft: (id: string) =>
    setState((s) => ({ drafts: Object.fromEntries(Object.entries(s.drafts).filter(([k]) => k !== id)) })),
  addAttempt: (attempt: Attempt) => {
    actions.discardDraft(attempt.challengeId)
    setState((s) => ({ attempts: [...s.attempts, attempt] }))
  },
  addChallenge: (c: Challenge) => setState((s) => ({ generated: [...s.generated, c] })),
  toggleShortlist: (id: string) =>
    setState((s) => ({ shortlist: s.shortlist.includes(id) ? s.shortlist.filter((x) => x !== id) : [...s.shortlist, id] })),
  setRoadmap: (id: string | null) => setState(() => ({ roadmap: id })),
  toggleStep: (id: string) =>
    setState((s) => ({ roadmapDone: s.roadmapDone.includes(id) ? s.roadmapDone.filter((x) => x !== id) : [...s.roadmapDone, id] })),
  apply: (roleId: string, candidateName: string) =>
    setState((s) => s.applications.some((a) => a.candidateId === YOU_ID && a.roleId === roleId) ? {} : {
      applications: [{ id: `app-${Date.now()}`, candidateId: YOU_ID, candidateName, roleId, appliedAt: new Date().toISOString(), stage: 'new', messages: [] }, ...s.applications],
    }),
  /** Moves an application and records the message sent to the applicant. */
  move: (id: string, stage: Stage, message?: Omit<Message, 'sentAt'>) =>
    setState((s) => ({
      applications: s.applications.map((a) => a.id !== id ? a : {
        ...a, stage, messages: message ? [...a.messages, { ...message, sentAt: new Date().toISOString() }] : a.messages,
      }),
    })),
  invite: (candidateId: string, candidateName: string, roleId: string, text: string) =>
    setState((s) => ({
      applications: [{ id: `app-${Date.now()}`, candidateId, candidateName, roleId, appliedAt: new Date().toISOString(), stage: 'interview',
        messages: [{ kind: 'interview', text, sentAt: new Date().toISOString() }] }, ...s.applications],
    })),
  toggleCompare: (id: string) =>
    setState((s) => ({ compare: s.compare.includes(id) ? s.compare.filter((x) => x !== id) : s.compare.length < 3 ? [...s.compare, id] : s.compare })),
}

export const allChallenges = (s: State) => [...CHALLENGES, ...s.generated]

export const YOU_ID = 'you'
export function youRecord(s: State): CandidateRecord | null {
  if (!s.attempts.length) return null
  return {
    id: YOU_ID, isYou: true,
    name: s.profile?.name || 'Demo candidate',
    headline: 'This browser’s candidate profile',
    goal: s.profile?.goal ?? 'Internship',
    attempts: s.attempts,
    study: s.profile?.study,
  }
}
