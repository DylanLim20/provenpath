import { SYNTHETIC_CANDIDATES } from '../../data/people'
import type { CandidateRecord } from '../../domain/types'
import { useStore, youRecord } from '../../store/store'

/** The candidate from this browser appears first once they have evidence. */
export function useCandidates(): CandidateRecord[] {
  const you = youRecord(useStore())
  return you ? [you, ...SYNTHETIC_CANDIDATES] : SYNTHETIC_CANDIDATES
}

export const displayName = (c: CandidateRecord, all: CandidateRecord[], blind: boolean) =>
  blind ? `Candidate ${String.fromCharCode(65 + all.indexOf(c))}` : c.name
