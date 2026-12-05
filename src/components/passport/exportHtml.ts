import { criterion } from '../../domain/rubric'
import { skillSummary } from '../../domain/insights'
import type { CandidateRecord, Profile } from '../../domain/types'
import { METHOD } from './CriteriaList'

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** A self-contained, printable copy that opens on any device. Not a verified credential. */
export function passportHtml(candidate: CandidateRecord, profile: Profile | null, exportedAt: string) {
  const skills = skillSummary(candidate.attempts)
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProvenPath passport: ${esc(candidate.name)}</title>
<style>body{font:15px/1.6 system-ui,sans-serif;color:#172033;max-width:760px;margin:32px auto;padding:0 16px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #e5e7eb;padding:6px;text-align:left;vertical-align:top}.note{background:#f0edff;border-radius:12px;padding:12px}section{break-inside:avoid;margin-top:28px}</style>
<h1>${esc(candidate.name)}: skill passport</h1>
<p>${profile ? `${esc(profile.interests.join(', '))} · ${esc(profile.level)} · Goal: ${esc(profile.goal)}` : ''}</p>
<p class="note">Exported ${esc(exportedAt)} from a ProvenPath hackathon prototype. Simulated, self-completed assessments. This file is not independently verified and is not a professional qualification.</p>
<section><h2>Demonstrated skills</h2><table><tr><th>Skill</th><th>Best score</th><th>Evidence from</th></tr>
${skills.map((s) => `<tr><td>${esc(s.name)}</td><td>${s.score}</td><td>${esc(s.sources.map((x) => `${x.attempt.challengeTitle} (${x.score})`).join('; '))}</td></tr>`).join('')}</table></section>
${candidate.attempts.map((a) => `<section><h2>${esc(a.challengeTitle)}: ${a.evaluation.overall}/100</h2>
<p>${esc(a.difficulty)} · ${esc(a.submittedAt.slice(0, 10))}${a.sample ? ' · preloaded sample data' : ''}</p>
<table><tr><th>Criterion</th><th>Score</th><th>Method and evidence</th></tr>
${a.evaluation.criteria.map((c) => `<tr><td>${esc(criterion(c.id).label)} (${criterion(c.id).weight}%)</td><td>${c.score}</td><td><em>${METHOD[c.method]}</em>. ${esc(c.explanation)}<br>${c.evidence.map(esc).join('<br>')}</td></tr>`).join('')}</table></section>`).join('')}
</html>`
}
