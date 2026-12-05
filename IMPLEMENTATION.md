# Implementation notes

## Architecture

```
src/domain      types, rubric, scoring, matching, recommendations (pure functions)
src/data        challenges, synthetic candidates, role requirements
src/services/ai the only place the UI calls AI; response validation
src/store       one LocalStorage-backed store
src/components  UI primitives, layout, passport pieces
src/pages       landing, candidate/, employer/
server          AI proxy mounted on the Vite dev and preview servers
tests           scoring, validation, matching, export escaping
```

React, Vite, TypeScript, Tailwind CSS 4, Framer Motion, Recharts, Lucide, React Router (hash routes). UI primitives are hand-written in the shadcn style; the shadcn package itself is not used.

## The three AI capabilities

1. **Challenge generation** (Employer → Create challenge): scenario, evidence, tasks, outcomes under the shared rubric. The employer reviews it before publishing.
2. **Evidence-based assessment:** rules score selections; the model scores only reasoning and communication (35% of the total). Scores must be numbers from 0 to 100; quotes must appear in the candidate's text.
3. **Adaptive recommendation:** picks an unfinished challenge from the latest weakest criterion, category and interests. This is rule-based, not a model.

Synthetic candidates' scores are produced by running the real scoring engine on sample answers.

## Don Norman's principles

| Principle | Where |
|---|---|
| Discoverability | One dominant action per main screen; portal switch and nav always visible |
| Feedback | Autosave status, progress bar, word counts, evaluating state, toasts, empty and loading states |
| Conceptual model | Choose → complete → feedback → passport → share, with the same terms throughout |
| Affordances | Bordered buttons and fields; selectable cards built on real radios and checkboxes |
| Signifiers | Text with icons; status uses words and icons, not colour alone; hints beside inputs |
| Mapping | Step order matches an investigation; Back left, Next right; progress reflects real requirements |
| Constraints | Submit disabled until complete; review step; confirmations for submit, clear and reset; drafts survive reload |

## Security and fairness

- API key is server-side only; request bodies are size-limited and must be JSON.
- Model output is validated; React escapes rendered text; the HTML export escapes candidate input.
- No photos, age, gender or ethnicity. Optional name hiding for reviewers (it does not scrub names typed inside written answers).
- No automatic rejection. Ordering is explained on screen.

## Verified

- Type check, lint, 16 unit tests, production build.
- In-browser: SOC flow to results, autosave across reload, filters, comparison limit of three, challenge generation, reset.
- No horizontal overflow at 375 px on 13 routes; spot checks of keyboard selection, focus ring and Escape on dialogs.
- Server AI route against a local stand-in API: key not returned to the browser, non-JSON and oversized requests refused.

## Not done or not verified

- **No real Gemini or OpenAI call has been made.** The Gemini request path has not been executed at all.
- No formal WCAG 2.2 AA audit or screen reader test.
- Print layout, clipboard copy and the downloaded file were not checked visually.
- No testing with real candidates or employers; scores are not validated for hiring.
- Demo-mode text scoring is generous to answers that use the expected words.
- Answer keys are in the browser bundle, so a determined user can read them or edit their results.
- Passports are local only: no accounts, identity checks or public verification. A share link works only in the same browser.
- Challenges other than the SOC email use a simpler seeded format.
- Templates in demo mode do not truly tailor difficulty or target skills.
- Main JavaScript bundle is about 170 kB gzipped; Vite warns about its size.

## Future

Server-side scoring and accounts; verifiable credentials; assessor moderation; a larger, validated challenge bank; Bahasa Malaysia and Chinese interfaces; university and recruitment integrations.
