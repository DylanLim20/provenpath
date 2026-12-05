import { Badge, Progress } from '../ui'
import { criterion } from '../../domain/rubric'
import type { CriterionResult, ScoringMethod } from '../../domain/types'

export const METHOD: Record<ScoringMethod, string> = { rules: 'Rule-based', ai: 'AI-assessed', 'demo-text': 'Demo text rules' }

export function CriteriaList({ criteria }: { criteria: CriterionResult[] }) {
  return (
    <ul className="space-y-5">
      {criteria.map((c) => {
        const k = criterion(c.id)
        return (
          <li key={c.id} className="print-break-avoid">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">{k.label} <span className="text-sm font-normal text-muted">· {k.weight}% weight</span></span>
              <span className="flex items-center gap-2"><Badge tone={c.method === 'ai' ? 'lavender' : 'neutral'}>{METHOD[c.method]}</Badge><strong>{c.score}</strong></span>
            </div>
            <Progress value={c.score} label={k.label} />
            <p className="mt-1.5 text-sm">{c.explanation}</p>
            {c.evidence.length > 0 && (
              <ul className="mt-1.5 space-y-1 border-l-3 border-lavender pl-3 text-sm text-muted">{c.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}
