import { socChallenge } from './soc'
import type { ActionOption, Challenge, ClassificationOption, EvidenceItem } from '../domain/types'

const ev = (id: string, label: string, detail: string, relevant: boolean, why: string): EvidenceItem => ({ id, label, detail, relevant, why })
const cls = (id: string, label: string, credit: number): ClassificationOption => ({ id, label, credit })
const act = (id: string, label: string, kind: ActionOption['kind'], why: string): ActionOption => ({ id, label, kind, why })
const severities = (low: number, medium: number, high: number): ClassificationOption[] => [
  cls('low', 'Low', low), cls('medium', 'Medium', medium), cls('high', 'High', high),
]
const concept = (id: string, label: string, ...patterns: string[]) => ({ id, label, patterns })

const loginTriage: Challenge = {
  id: 'soc-triage', title: 'Triage a suspicious login alert', category: 'Cybersecurity', difficulty: 'Intermediate', minutes: 10,
  summary: 'An impossible-travel alert fires for an operations account. Decide what to do first.',
  role: 'Junior SOC Analyst',
  scenario: 'At 02:13 an alert fires for the account of an operations lead at the fictional Teratai Logistics.',
  context: ['The staff member normally signs in from Selangor during office hours.', 'You can disable sessions, reset passwords and read sign-in logs.'],
  tasks: ['Flag the evidence that matters', 'Classify and rate the alert', 'Choose response actions', 'Explain and report'],
  expectedOutcomes: ['Contains the account quickly', 'Preserves evidence', 'Escalates with clear facts'],
  evidence: [
    ev('geo', 'Location change', 'Sign-in from Petaling Jaya 21:40, then from an overseas hosting network 02:11', true, 'the travel is not physically possible.'),
    ev('mfa', 'MFA prompts', '14 push prompts in 4 minutes, the last one approved', true, 'this pattern suggests MFA fatigue.'),
    ev('rule', 'Mailbox rule', 'New rule forwards invoices to an external address at 02:15', true, 'attackers use forwarding rules to collect data.'),
    ev('agent', 'Device', 'Unrecognised device and browser', true, 'the device has never been seen for this user.'),
    ev('pw', 'Password age', 'Changed 40 days ago', false, 'a recent password change is not a warning sign.'),
    ev('lic', 'Licence type', 'Standard staff licence', false, 'licence type says nothing about compromise.'),
  ],
  classificationPrompt: 'What is most likely happening?',
  classifications: [cls('takeover', 'Account takeover in progress', 1), cls('vpn', 'Staff member using a VPN', 0.2), cls('false', 'False positive', 0)],
  severityPrompt: 'How severe is it?', severities: severities(0, 0.4, 1),
  actionPrompt: 'Which actions will you take?',
  actions: [
    act('revoke', 'Revoke all sessions and reset the password', 'core', 'it removes the attacker’s access.'),
    act('rule', 'Disable and record the forwarding rule', 'core', 'it stops data leaving and keeps evidence.'),
    act('logs', 'Review sign-in and mail logs for what was accessed', 'core', 'it establishes the impact.'),
    act('esc', 'Escalate to the incident lead', 'core', 'an active takeover needs ownership.'),
    act('call', 'Call the staff member on a known number', 'helpful', 'it verifies the activity out of band.'),
    act('email', 'Email the staff member at the affected mailbox', 'harmful', 'the attacker may be reading it.'),
    act('wait', 'Wait until office hours', 'harmful', 'it gives the attacker more time.'),
  ],
  reasoningPrompt: 'Why did you reach this decision?', reportPrompt: 'Write the escalation note.',
  concepts: [
    concept('travel', 'Impossible travel', 'travel', 'location', 'overseas'), concept('mfa', 'MFA fatigue', '\\bmfa\\b', 'prompt', 'push'),
    concept('fwd', 'Forwarding rule', 'forward', 'rule'), concept('contain', 'Containment', 'revoke', 'reset', 'session', 'contain'),
    concept('impact', 'Impact check', '\\blogs?\\b', 'access', 'invoice'),
  ],
  skills: [
    { name: 'Incident triage', criteria: ['decision', 'risk'] }, { name: 'Threat identification', criteria: ['technical'] },
    { name: 'Analytical reasoning', criteria: ['reasoning'] }, { name: 'Communication', criteria: ['communication'] },
  ],
}

const debugging: Challenge = {
  id: 'dev-debug', title: 'Debug a broken application', category: 'Software Engineering', difficulty: 'Intermediate', minutes: 12,
  summary: 'A checkout total is wrong in production. Find the cause and ship a safe fix.',
  role: 'Junior Software Engineer',
  scenario: 'A Malaysian online bookshop reports that some carts show totals like RM 1020 instead of RM 30.',
  context: ['function total(items) { return items.reduce((sum, i) => sum + i.price, 0) }', 'Prices for imported items now come from a new supplier API.'],
  tasks: ['Flag the clues', 'Name the root cause', 'Choose how to fix it', 'Explain and report'],
  expectedOutcomes: ['Finds the type mismatch', 'Adds validation and a test'],
  evidence: [
    ev('str', 'API sample', '{ "id": 7, "price": "20" }', true, 'the price arrives as a string, so + concatenates.'),
    ev('only', 'Which carts fail', 'Only carts containing imported items', true, 'it points to the new data source.'),
    ev('dep', 'Recent change', 'Supplier API integration released yesterday', true, 'the timing matches the first reports.'),
    ev('css', 'Styling change', 'Button colour updated last week', false, 'styling cannot change arithmetic.'),
    ev('cpu', 'Server load', 'CPU at 35%', false, 'load is normal.'),
  ],
  classificationPrompt: 'What is the root cause?',
  classifications: [cls('type', 'String prices are concatenated instead of added', 1), cls('float', 'Floating point rounding', 0.2), cls('cache', 'Stale browser cache', 0)],
  severityPrompt: 'How severe is it?', severities: severities(0, 0.5, 1),
  actionPrompt: 'What will you do?',
  actions: [
    act('parse', 'Convert and validate prices where API data enters', 'core', 'it fixes the cause at the boundary.'),
    act('test', 'Add a test with string and invalid prices', 'core', 'it prevents a repeat.'),
    act('orders', 'Check which orders were charged wrongly', 'core', 'customers may need refunds.'),
    act('log', 'Log rejected supplier records', 'helpful', 'it speeds up future diagnosis.'),
    act('hide', 'Cap the displayed total at RM 500', 'harmful', 'it hides the bug and corrupts orders.'),
    act('prod', 'Edit the live server file directly without review', 'harmful', 'it skips review and rollback.'),
  ],
  reasoningPrompt: 'How did you find the cause?', reportPrompt: 'Write the bug report and fix summary.',
  concepts: [
    concept('type', 'Type mismatch', 'string', '\\btype', 'concatenat'), concept('api', 'Supplier data', '\\bapi\\b', 'supplier', 'import'),
    concept('val', 'Validation', 'valid', 'pars', 'number\\(', 'convert'), concept('test', 'Testing', '\\btests?\\b'),
    concept('cust', 'Customer impact', 'order', 'customer', 'refund', 'charg'),
  ],
  skills: [
    { name: 'Debugging', criteria: ['technical', 'decision'] }, { name: 'Analytical reasoning', criteria: ['reasoning'] },
    { name: 'Risk awareness', criteria: ['risk'] }, { name: 'Communication', criteria: ['communication'] },
  ],
}

const sales: Challenge = {
  id: 'data-sales', title: 'Interpret business sales data', category: 'Data Analytics', difficulty: 'Beginner', minutes: 10,
  summary: 'Revenue is up but profit is down at a Penang snack exporter. Work out why.',
  role: 'Junior Data Analyst',
  scenario: 'The owner of a small snack exporter asks why profit fell while revenue grew this quarter. All figures are synthetic.',
  context: ['Revenue: Q2 RM 200k, Q3 RM 232k.', 'Gross profit: Q2 RM 70k, Q3 RM 61k.'],
  tasks: ['Flag the figures that explain the change', 'State your conclusion', 'Recommend actions', 'Explain and report'],
  expectedOutcomes: ['Identifies margin erosion', 'Recommends a measured next step'],
  evidence: [
    ev('promo', 'Discounting', 'Average discount rose from 5% to 18%', true, 'deeper discounts reduce margin.'),
    ev('mix', 'Product mix', 'Low-margin bundles grew from 20% to 45% of sales', true, 'the mix shifted to less profitable items.'),
    ev('ship', 'Shipping cost', 'Per-order export shipping up 22%', true, 'higher costs reduce profit per order.'),
    ev('visits', 'Website visits', 'Up 4%', false, 'a small traffic change does not explain margin.'),
    ev('staff', 'Headcount', 'Unchanged', false, 'no change, so it cannot explain the drop.'),
  ],
  classificationPrompt: 'What best explains the result?',
  classifications: [cls('margin', 'Margin erosion from discounts, mix and shipping', 1), cls('demand', 'Falling customer demand', 0), cls('season', 'Normal seasonality', 0.1)],
  severityPrompt: 'How urgent is it?', severities: severities(0, 0.7, 1),
  actionPrompt: 'What do you recommend?',
  actions: [
    act('segment', 'Break down margin by product and market', 'core', 'it shows where profit is lost.'),
    act('disc', 'Test a lower discount level on bundles', 'core', 'it checks the effect before a wide change.'),
    act('freight', 'Compare shipping providers or minimum order values', 'core', 'it addresses the cost increase.'),
    act('dash', 'Track margin weekly', 'helpful', 'it catches problems sooner.'),
    act('cut', 'Stop all exports immediately', 'harmful', 'it is drastic and unsupported by the data.'),
    act('report', 'Report only the revenue growth', 'harmful', 'it misleads the owner.'),
  ],
  reasoningPrompt: 'Which figures support your conclusion?', reportPrompt: 'Write a short summary for the owner.',
  concepts: [
    concept('margin', 'Margin', 'margin', 'profit'), concept('disc', 'Discounting', 'discount', 'promo'),
    concept('mix', 'Product mix', 'bundle', '\\bmix\\b'), concept('ship', 'Shipping cost', 'shipping', 'freight', 'cost'),
    concept('test', 'Testing before changing', '\\btest', 'trial', 'measure', 'monitor'),
  ],
  skills: [
    { name: 'Data interpretation', criteria: ['technical'] }, { name: 'Analytical reasoning', criteria: ['reasoning'] },
    { name: 'Business judgement', criteria: ['decision', 'risk'] }, { name: 'Communication', criteria: ['communication'] },
  ],
}

const checkout: Challenge = {
  id: 'ux-checkout', title: 'Improve a confusing checkout page', category: 'UI/UX Design', difficulty: 'Beginner', minutes: 10,
  summary: 'Shoppers abandon a mobile checkout. Diagnose the friction and propose changes.',
  role: 'Junior UI/UX Designer',
  scenario: 'A fictional local grocer sees many people leave on the payment step of its mobile checkout.',
  context: ['Most visitors use a phone.', 'You have one week for changes.'],
  tasks: ['Flag usability problems', 'Name the main issue', 'Choose changes', 'Explain and report'],
  expectedOutcomes: ['Prioritises clarity and error recovery'],
  evidence: [
    ev('account', 'Forced account', 'Must register before paying', true, 'it adds effort at the worst moment.'),
    ev('fee', 'Delivery fee', 'Shown only after payment details', true, 'surprise costs break trust.'),
    ev('error', 'Error message', '“Invalid input” with no field named', true, 'users cannot tell what to fix.'),
    ev('buttons', 'Two equal buttons', '“Cancel” and “Pay” look identical', true, 'the primary action is not signified.'),
    ev('logo', 'Logo position', 'Top left', false, 'this is a common, expected placement.'),
    ev('font', 'Brand colour', 'Green header', false, 'colour choice alone does not block checkout.'),
  ],
  classificationPrompt: 'What is the main problem?',
  classifications: [cls('friction', 'Friction and unclear feedback at the moment of payment', 1), cls('brand', 'Weak branding', 0), cls('speed', 'Too few products', 0)],
  severityPrompt: 'How urgent is it?', severities: severities(0, 0.6, 1),
  actionPrompt: 'Which changes will you make?',
  actions: [
    act('guest', 'Allow guest checkout', 'core', 'it removes a barrier.'),
    act('cost', 'Show the full total, including delivery, early', 'core', 'it removes surprises.'),
    act('errors', 'Name the field and explain how to fix errors', 'core', 'it gives usable feedback.'),
    act('test', 'Test the new flow with a few shoppers', 'core', 'it checks the change works.'),
    act('hier', 'Make “Pay” visually primary', 'helpful', 'it signifies the main action.'),
    act('timer', 'Add a countdown timer to rush buyers', 'harmful', 'it pressures users and harms trust.'),
    act('hide', 'Hide the cancel option', 'harmful', 'it removes user control.'),
  ],
  reasoningPrompt: 'Which usability principles guided you?', reportPrompt: 'Write the design recommendation.',
  concepts: [
    concept('guest', 'Account barrier', 'account', 'guest', 'regist'), concept('cost', 'Cost transparency', '\\bfee', 'cost', 'total', 'delivery'),
    concept('fb', 'Feedback', 'error', 'feedback', 'message'), concept('mob', 'Mobile context', 'mobile', 'phone'),
    concept('test', 'User testing', '\\btest', 'user research', 'shopper'),
  ],
  skills: [
    { name: 'Usability analysis', criteria: ['technical'] }, { name: 'Design decisions', criteria: ['decision', 'risk'] },
    { name: 'Analytical reasoning', criteria: ['reasoning'] }, { name: 'Communication', criteria: ['communication'] },
  ],
}

const support: Challenge = {
  id: 'cs-unhappy', title: 'Respond to an unhappy customer', category: 'Customer Support', difficulty: 'Beginner', minutes: 8,
  summary: 'A delayed order before a family event. Handle it with care and accuracy.',
  role: 'Customer Support Associate',
  scenario: 'A customer writes: “My order was due Monday. I need it for my family event on Saturday and nobody has replied. I want a refund NOW.”',
  context: ['Courier record: parcel held at the sorting hub, wrong postcode on label.', 'Policy: free express reship or full refund for company errors.'],
  tasks: ['Flag the facts that matter', 'Assess the situation', 'Choose actions', 'Explain, then write your reply'],
  expectedOutcomes: ['Acknowledges, explains and offers real options'],
  evidence: [
    ev('deadline', 'Event date', 'Needed by Saturday', true, 'it sets the real deadline.'),
    ev('noreply', 'Earlier silence', 'No response to the first message', true, 'it explains the frustration and needs an apology.'),
    ev('label', 'Courier record', 'Wrong postcode on our label', true, 'it is a company error, so policy applies.'),
    ev('caps', 'Capital letters', '“NOW”', false, 'tone signals emotion, not a fact to act on.'),
    ev('value', 'Order value', 'RM 86', false, 'the value does not change the duty to fix it.'),
  ],
  classificationPrompt: 'What is the situation?',
  classifications: [cls('ours', 'Our error with a time-critical need', 1), cls('courier', 'Courier’s fault only', 0.2), cls('abuse', 'Abusive customer', 0)],
  severityPrompt: 'What priority?', severities: severities(0, 0.5, 1),
  actionPrompt: 'What will you do?',
  actions: [
    act('apol', 'Apologise and explain the cause honestly', 'core', 'it rebuilds trust.'),
    act('offer', 'Offer express reship or full refund, their choice', 'core', 'it follows policy and respects the customer.'),
    act('follow', 'Commit to an update time and keep it', 'core', 'it prevents another silence.'),
    act('flag', 'Report the labelling error internally', 'helpful', 'it helps prevent repeats.'),
    act('blame', 'Blame the courier', 'harmful', 'it is inaccurate.'),
    act('promise', 'Guarantee delivery without checking', 'harmful', 'a broken promise makes it worse.'),
  ],
  reasoningPrompt: 'Why is this the right approach?', reportPrompt: 'Write your reply to the customer.',
  concepts: [
    concept('sorry', 'Apology', 'sorry', 'apolog'), concept('cause', 'Honest cause', 'postcode', 'label', 'our (error|mistake)'),
    concept('opt', 'Options', 'refund', 'reship', 'express'), concept('time', 'Deadline', 'saturday', 'event', 'deadline'),
    concept('follow', 'Follow-up', 'update', 'follow', 'today', 'confirm'),
  ],
  skills: [
    { name: 'Customer empathy', criteria: ['reasoning', 'communication'] }, { name: 'Problem resolution', criteria: ['decision', 'technical'] },
    { name: 'Risk awareness', criteria: ['risk'] }, { name: 'Communication', criteria: ['communication'] },
  ],
}

const campaign: Challenge = {
  id: 'mkt-campaign', title: 'Design a campaign strategy', category: 'Digital Marketing', difficulty: 'Intermediate', minutes: 12,
  summary: 'Plan a small-budget launch for a Melaka batik studio’s online workshop.',
  role: 'Digital Marketing Executive',
  scenario: 'A fictional batik studio has RM 1,500 and four weeks to fill 40 seats in a new online workshop.',
  context: ['Existing list: 600 past customers.', 'Past posts: process videos perform best.'],
  tasks: ['Flag the useful insights', 'Choose the strategy', 'Pick actions', 'Explain and report'],
  expectedOutcomes: ['Uses owned audience and measures results'],
  evidence: [
    ev('list', 'Email list', '600 past customers, 41% open rate', true, 'it is a warm, low-cost audience.'),
    ev('video', 'Content performance', 'Process videos get 3x the saves', true, 'it shows what format works.'),
    ev('budget', 'Budget', 'RM 1,500 total', true, 'it limits paid reach.'),
    ev('font', 'Logo font', 'Serif', false, 'it does not affect the plan.'),
    ev('comp', 'Unrelated trend', 'A dance challenge is popular', false, 'it is not relevant to this audience.'),
  ],
  classificationPrompt: 'Which strategy fits best?',
  classifications: [cls('owned', 'Warm audience first, then small targeted tests', 1), cls('ads', 'Spend everything on broad ads', 0.1), cls('influ', 'One large celebrity post', 0)],
  severityPrompt: 'How tight is the delivery risk?', severities: severities(0.2, 0.8, 1),
  actionPrompt: 'What will you do?',
  actions: [
    act('email', 'Email past customers with an early offer', 'core', 'it reaches warm leads cheaply.'),
    act('vid', 'Publish short process videos', 'core', 'it uses the strongest format.'),
    act('test', 'Test small ad sets before scaling', 'core', 'it protects the budget.'),
    act('measure', 'Track sign-ups by channel weekly', 'core', 'it guides spending.'),
    act('refer', 'Offer a bring-a-friend discount', 'helpful', 'it extends reach.'),
    act('buy', 'Buy an email list', 'harmful', 'it breaches consent expectations and damages reputation.'),
    act('fake', 'Post invented reviews', 'harmful', 'it deceives customers.'),
  ],
  reasoningPrompt: 'Why this plan?', reportPrompt: 'Write the campaign summary.',
  concepts: [
    concept('aud', 'Audience', 'customer', 'audience', 'list'), concept('video', 'Content format', 'video', 'content'),
    concept('budget', 'Budget', 'budget', 'cost', '\\brm\\b'), concept('measure', 'Measurement', 'track', 'measure', 'sign-?up', 'conversion'),
    concept('test', 'Testing', '\\btest'),
  ],
  skills: [
    { name: 'Audience insight', criteria: ['technical'] }, { name: 'Campaign planning', criteria: ['decision', 'risk'] },
    { name: 'Analytical reasoning', criteria: ['reasoning'] }, { name: 'Communication', criteria: ['communication'] },
  ],
}

export const CHALLENGES: Challenge[] = [socChallenge, debugging, sales, checkout, support, campaign, loginTriage]
export const CATEGORIES = ['Cybersecurity', 'Software Engineering', 'Data Analytics', 'UI/UX Design', 'Digital Marketing', 'Customer Support'] as const
