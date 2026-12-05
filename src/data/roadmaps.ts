/* Sample career roadmaps. Step content is illustrative and still needs real
   Malaysian sources before it is presented as advice. */

export type StepKind = 'learn' | 'prove' | 'build' | 'apply'

export interface RoadmapStep {
  id: string
  kind: StepKind
  title: string
  detail: string
  /** Prove steps tick themselves once this skill is demonstrated in the passport. */
  skill?: string
  /** Challenge that proves the skill. */
  challengeId?: string
}

export interface Roadmap {
  id: string
  title: string
  summary: string
  /** Employer role a finished roadmap applies to. */
  roleId: string
  steps: RoadmapStep[]
}

export const ROADMAPS: Roadmap[] = [
  {
    id: 'data', title: 'Data analyst', roleId: 'analyst',
    summary: 'Turns business numbers into clear decisions for owners and managers.',
    steps: [
      { id: 'data-1', kind: 'learn', title: 'Spreadsheet basics', detail: 'Formulas, pivot tables, cleaning messy data.' },
      { id: 'data-2', kind: 'learn', title: 'SQL fundamentals', detail: 'SELECT, JOIN, GROUP BY on a sample sales database.' },
      { id: 'data-3', kind: 'prove', title: 'Read business data', detail: 'Explain why profit fell when sales grew.', skill: 'Data interpretation', challengeId: 'data-sales' },
      { id: 'data-4', kind: 'prove', title: 'Explain your reasoning', detail: 'Back every conclusion with evidence.', skill: 'Analytical reasoning', challengeId: 'data-sales' },
      { id: 'data-5', kind: 'build', title: 'Dashboard project', detail: 'One dashboard on a public Malaysian dataset.' },
      { id: 'data-6', kind: 'apply', title: 'Apply', detail: 'Junior Data Analyst Intern' },
    ],
  },
  {
    id: 'soc', title: 'Cybersecurity (SOC) analyst', roleId: 'soc-intern',
    summary: 'Watches security alerts and handles first-line incidents.',
    steps: [
      { id: 'soc-1', kind: 'learn', title: 'Networking basics', detail: 'IP, DNS, ports, how email is delivered.' },
      { id: 'soc-2', kind: 'learn', title: 'Security fundamentals', detail: 'Phishing, malware, account takeover, MFA.' },
      { id: 'soc-3', kind: 'prove', title: 'Spot a threat', detail: 'Investigate a suspicious payroll email.', skill: 'Threat identification', challengeId: 'soc-phishing' },
      { id: 'soc-4', kind: 'prove', title: 'Triage an incident', detail: 'Decide severity and next actions.', skill: 'Incident triage', challengeId: 'soc-triage' },
      { id: 'soc-5', kind: 'build', title: 'Home lab write-up', detail: 'Log analysis exercise, written up as a short report.' },
      { id: 'soc-6', kind: 'apply', title: 'Apply', detail: 'Junior SOC Analyst Intern' },
    ],
  },
  {
    id: 'dev', title: 'Software developer', roleId: 'dev-intern',
    summary: 'Builds and fixes web applications in a small team.',
    steps: [
      { id: 'dev-1', kind: 'learn', title: 'One language well', detail: 'JavaScript or Python: data types, functions, errors.' },
      { id: 'dev-2', kind: 'learn', title: 'Git and testing', detail: 'Branches, pull requests, writing a unit test.' },
      { id: 'dev-3', kind: 'prove', title: 'Debug real code', detail: 'Find why order totals are wrong.', skill: 'Debugging', challengeId: 'dev-debug' },
      { id: 'dev-4', kind: 'prove', title: 'Think about risk', detail: 'Fix without breaking other customers.', skill: 'Risk awareness', challengeId: 'dev-debug' },
      { id: 'dev-5', kind: 'build', title: 'Portfolio app', detail: 'A small deployed app with a README.' },
      { id: 'dev-6', kind: 'apply', title: 'Apply', detail: 'Junior Software Developer Intern' },
    ],
  },
  {
    id: 'mkt', title: 'Digital marketing', roleId: 'marketing',
    summary: 'Plans campaigns and reports what worked for a small brand.',
    steps: [
      { id: 'mkt-1', kind: 'learn', title: 'Marketing basics', detail: 'Audiences, funnels, key metrics.' },
      { id: 'mkt-2', kind: 'learn', title: 'Social and search ads', detail: 'Set up and read a small campaign.' },
      { id: 'mkt-3', kind: 'prove', title: 'Know the audience', detail: 'Pick who to target and why.', skill: 'Audience insight', challengeId: 'mkt-campaign' },
      { id: 'mkt-4', kind: 'prove', title: 'Plan a campaign', detail: 'Budget, channels and a way to measure it.', skill: 'Campaign planning', challengeId: 'mkt-campaign' },
      { id: 'mkt-5', kind: 'build', title: 'Campaign case study', detail: 'Run a tiny campaign for a club or local shop.' },
      { id: 'mkt-6', kind: 'apply', title: 'Apply', detail: 'Digital Marketing Executive' },
    ],
  },
]
