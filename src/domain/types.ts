export type Category =
  | 'Cybersecurity' | 'Software Engineering' | 'Data Analytics'
  | 'UI/UX Design' | 'Digital Marketing' | 'Customer Support'
export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced'
export type CareerGoal = 'Internship' | 'First full-time job' | 'Career transition' | 'Personal development'

export type CriterionId = 'technical' | 'reasoning' | 'decision' | 'risk' | 'communication'

export interface Criterion { id: CriterionId; label: string; weight: number; description: string }

export interface EvidenceItem {
  id: string
  /** Short neutral label. Must not hint at whether the item matters. */
  label: string
  detail: string
  relevant: boolean
  /** Shown only after submission. */
  why: string
}

export interface Option {
  id: string
  label: string
  hint?: string
}

export interface ClassificationOption extends Option { credit: number }

export interface ActionOption extends Option {
  /** core: expected. helpful: fine, no penalty. harmful: increases risk. */
  kind: 'core' | 'helpful' | 'harmful'
  why: string
}

export interface Concept {
  id: string
  label: string
  patterns: string[]
}

export interface Challenge {
  id: string
  title: string
  category: Category
  difficulty: Difficulty
  minutes: number
  summary: string
  role: string
  scenario: string
  context: string[]
  tasks: string[]
  expectedOutcomes: string[]
  evidence: EvidenceItem[]
  classificationPrompt: string
  classifications: ClassificationOption[]
  severityPrompt: string
  severities: ClassificationOption[]
  actionPrompt: string
  actions: ActionOption[]
  reasoningPrompt: string
  reportPrompt: string
  concepts: Concept[]
  /** Skill name to the rubric criteria that provide evidence for it. */
  skills: { name: string; criteria: CriterionId[] }[]
  generated?: boolean
}

export interface Responses {
  evidenceIds: string[]
  classificationId: string
  severityId: string
  actionIds: string[]
  reasoning: string
  report: string
}

export type ScoringMethod = 'rules' | 'ai' | 'demo-text'

export interface CriterionResult {
  id: CriterionId
  score: number
  method: ScoringMethod
  explanation: string
  evidence: string[]
}

export interface Evaluation {
  overall: number
  criteria: CriterionResult[]
  skills: { name: string; score: number }[]
  strengths: string[]
  improvements: string[]
  limitations: string[]
  mode: 'live' | 'demo'
}

export interface Attempt {
  id: string
  challengeId: string
  challengeTitle: string
  category: Category
  difficulty: Difficulty
  submittedAt: string
  responses: Responses
  evaluation: Evaluation
  /** Preloaded sample data rather than something completed in this browser. */
  sample?: boolean
}

export type StudyLevel = 'Diploma' | 'Degree' | 'Graduated' | 'Not studying'

export interface Study {
  level: StudyLevel
  field: string
  /** Expected (or actual) graduation month, YYYY-MM. */
  gradMonth: string
}

export interface Profile {
  name: string
  interests: Category[]
  level: Difficulty
  goal: CareerGoal
  study?: Study
}

/** Hiring board columns. "new" means the applicant has not been replied to yet. */
export type Stage = 'new' | 'interview' | 'offer' | 'rejected' | 'settled'

export type MessageKind = 'quick-no' | 'reject' | 'interview' | 'offer' | 'reject-after-interview' | 'hired'

export interface Message { kind: MessageKind; text: string; sentAt: string }

export interface Application {
  id: string
  /** Links to a candidate record when there is one (synthetic candidate or this browser's "you"). */
  candidateId?: string
  candidateName: string
  roleId: string
  appliedAt: string
  stage: Stage
  messages: Message[]
}

export interface RoleRequirement {
  id: string
  title: string
  company: string
  summary: string
  skills: { name: string; target: number }[]
}

export interface CandidateRecord {
  id: string
  name: string
  headline: string
  goal: CareerGoal
  attempts: Attempt[]
  isYou?: boolean
  study?: Study
}
