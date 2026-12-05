import type { Criterion } from './types'

export const RUBRIC: Criterion[] = [
  { id: 'technical', label: 'Technical understanding', weight: 30, description: 'Picks out the evidence that matters and leaves the noise.' },
  { id: 'reasoning', label: 'Evidence-based reasoning', weight: 25, description: 'Explains the conclusion using what the scenario actually shows.' },
  { id: 'decision', label: 'Decision making', weight: 20, description: 'Classifies the situation and chooses proportionate actions.' },
  { id: 'risk', label: 'Risk awareness', weight: 15, description: 'Judges severity, covers key safeguards and avoids harmful steps.' },
  { id: 'communication', label: 'Communication', weight: 10, description: 'Writes a clear, structured report someone else can act on.' },
]

export const criterion = (id: string) => RUBRIC.find((c) => c.id === id)!

export const MIN_WORDS = { reasoning: 20, report: 15 }
export const MAX_CHARS = 2000
