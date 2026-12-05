import { useSyncExternalStore } from 'react'
import { CHALLENGES } from '../data/challenges'
import { DEMO_SOC_ANSWERS, sampleAttempt } from '../data/people'
import type { Attempt, CandidateRecord, Challenge, Profile, Responses } from '../domain/types'

export interface Draft { responses: Responses; step: number; savedAt: string }

export interface State {
  profile: Profile | null
  attempts: Attempt[]
  drafts: Record<string, Draft>
  generated: Challenge[]
  shortlist: string[]
  compare: string[]
  demoMode: boolean
}

const KEY = 'skillproof:v1'
export const emptyResponses: Responses = { evidenceIds: [], classificationId: '', severityId: '', actionIds: [], reasoning: '', report: '' }

const fresh = (): State => ({ profile: null, attempts: [], drafts: {}, generated: [], shortlist: [], compare: [], demoMode: false })

/** Preloaded, clearly labelled sample data for the presentation. */
export const demoState = (): State => ({
  ...fresh(),
  demoMode: true,
  profile: { name: 'Aina Demo', interests: ['Cybersecurity', 'Customer Support'], level: 'Beginner', goal: 'Internship' },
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
  }
}
