/* Synthetic candidates. Their scores are not typed in by hand: the same scoring
   engine used for real attempts runs over these sample answers. */
import { CHALLENGES } from './challenges'
import { buildEvaluation } from '../domain/scoring'
import type { Attempt, CandidateRecord, Responses, RoleRequirement } from '../domain/types'

export function sampleAttempt(owner: string, challengeId: string, date: string, responses: Responses): Attempt {
  const c = CHALLENGES.find((x) => x.id === challengeId)!
  return {
    id: `sample-${owner}-${challengeId}`, challengeId, challengeTitle: c.title, category: c.category,
    difficulty: c.difficulty, submittedAt: date, responses, evaluation: buildEvaluation(c, responses), sample: true,
  }
}

const R = (evidenceIds: string[], classificationId: string, severityId: string, actionIds: string[], reasoning: string, report: string): Responses =>
  ({ evidenceIds, classificationId, severityId, actionIds, reasoning, report })

export const DEMO_SOC_ANSWERS = R(
  ['domain', 'auth', 'link', 'urgency', 'replyto', 'attachment'], 'phish', 'high', ['search', 'block', 'reset', 'escalate', 'notify'],
  'This is phishing because the sender uses a lookalike domain with the digit 1, and SPF and DMARC both fail. The link text shows our portal but opens a different sign-in page, which suggests the goal is to steal credentials. The urgent deadline pressures staff on payroll day.',
  'Siti received a payroll phishing email and clicked the link but believes no password was entered. Her account may still be exposed. I recommend we quarantine all copies, block the domain, reset her password and escalate for review.',
)

export const SYNTHETIC_CANDIDATES: CandidateRecord[] = [
  {
    id: 'cand-a', name: 'Hafiz Demo', headline: 'Diploma in IT student', goal: 'Internship',
    attempts: [
      sampleAttempt('a', 'soc-phishing', '2026-11-18', R(['domain', 'link', 'urgency', 'greeting', 'time'], 'phish', 'medium', ['block', 'reset', 'notify'],
        'The domain looks strange and the link goes somewhere else, so I think someone wants the password. The message is very urgent.',
        'A staff member got a phishing email. I blocked it and reset the password. Staff should be warned.')),
    ],
  },
  {
    id: 'cand-b', name: 'Mei Demo', headline: 'Self-taught career switcher', goal: 'Career transition',
    attempts: [
      sampleAttempt('b', 'soc-phishing', '2026-11-20', R(['domain', 'replyto', 'auth', 'link', 'attachment', 'urgency', 'greeting'], 'phish', 'high', ['search', 'block', 'reset', 'logs', 'escalate'],
        'Several signals agree. The sender domain is a lookalike, SPF and DMARC fail, and replies go to an outside address. The link hides a different sign-in page and the attachment is really .html, which means the attacker wants credentials. Other mailboxes may hold copies, so the logs should show who else clicked.',
        'Payroll phishing reached Finance at 10:14. Siti clicked the link; password entry is unconfirmed. Risk is account compromise on payroll day. Next: quarantine all copies, block the domains, reset the account and review sign-in logs. Escalating now for review.')),
      sampleAttempt('b', 'soc-triage', '2026-11-27', R(['geo', 'mfa', 'rule', 'agent'], 'takeover', 'high', ['revoke', 'rule', 'logs', 'esc', 'call'],
        'The location change is impossible travel and the repeated MFA push prompts suggest fatigue approval. The new forwarding rule means invoices are leaving the mailbox, so we must revoke sessions and check logs.',
        'Active takeover of the operations account. Invoices may have been forwarded. Revoke sessions, disable the rule and review access logs. Incident lead should take ownership.')),
    ],
  },
  {
    id: 'cand-c', name: 'Arjun Demo', headline: 'Fresh computer science graduate', goal: 'First full-time job',
    attempts: [
      sampleAttempt('c', 'soc-phishing', '2026-11-22', R(['domain', 'auth', 'attachment', 'link', 'recipient'], 'malware', 'high', ['search', 'block', 'logs', 'visit'],
        'SPF, DKIM and DMARC results show the authentication is failing and the attachment has a double extension .html which could run something. The domain is spoofed.',
        'Suspicious email with a disguised attachment. Block the domain and check logs.')),
      sampleAttempt('c', 'dev-debug', '2026-11-25', R(['str', 'only', 'dep'], 'type', 'high', ['parse', 'test', 'orders'],
        'The API returns price as a string, which means JavaScript concatenates it. Only imported items fail because they come from the new supplier.',
        'Totals are wrong for imported items. Convert and validate prices, add a test and check affected orders for refunds.')),
    ],
  },
  {
    id: 'cand-d', name: 'Priya Demo', headline: 'Customer service background', goal: 'Career transition',
    attempts: [
      sampleAttempt('d', 'cs-unhappy', '2026-11-15', R(['deadline', 'noreply', 'label'], 'ours', 'high', ['apol', 'offer', 'follow', 'flag'],
        'The label had the wrong postcode, so this is our error. The customer has a Saturday deadline and was ignored, which explains the anger.',
        'I am so sorry for the delay and for not replying. Our label had the wrong postcode. I can send a free express replacement or refund you in full. I will confirm the courier timing with you today by 4pm.')),
      sampleAttempt('d', 'soc-phishing', '2026-11-28', R(['urgency', 'greeting', 'domain', 'link'], 'phish', 'high', ['block', 'escalate', 'notify', 'reset'],
        'The email is rushing people and the greeting is generic. The domain is not quite right, so I would not trust the link with my password.',
        'Siti reported a phishing email and clicked the link. I recommend resetting her password, warning staff and escalating to a senior analyst straight away.')),
    ],
  },
  {
    id: 'cand-e', name: 'Daniel Demo', headline: 'Business student exploring data', goal: 'Internship',
    attempts: [
      sampleAttempt('e', 'data-sales', '2026-11-24', R(['promo', 'mix', 'ship'], 'margin', 'medium', ['segment', 'disc', 'freight'],
        'Profit fell because discounts rose sharply and low margin bundles grew. Shipping cost also increased.',
        'Revenue grew but margin shrank. We should break down profit by product, test smaller discounts and review shipping.')),
    ],
  },
]

export const ROLES: RoleRequirement[] = [
  {
    id: 'soc-intern', title: 'Junior SOC Analyst Intern', company: 'Demo employer', summary: 'Monitors alerts and handles first-line incidents with supervision.',
    skills: [{ name: 'Threat identification', target: 70 }, { name: 'Incident triage', target: 70 }, { name: 'Analytical reasoning', target: 65 }, { name: 'Communication', target: 65 }],
  },
  {
    id: 'support', title: 'Customer Support Associate', company: 'Demo employer', summary: 'Resolves customer issues by chat and email.',
    skills: [{ name: 'Customer empathy', target: 70 }, { name: 'Problem resolution', target: 70 }, { name: 'Communication', target: 70 }],
  },
  {
    id: 'analyst', title: 'Junior Data Analyst Intern', company: 'Demo employer', summary: 'Explains business performance to non-technical owners.',
    skills: [{ name: 'Data interpretation', target: 70 }, { name: 'Analytical reasoning', target: 65 }, { name: 'Communication', target: 65 }],
  },
]
