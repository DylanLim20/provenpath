# ProvenPath

**Prove your skills, not just your qualifications.**
A hackathon prototype for the Malaysia AI Hackathon 2026, Track 05: Education, Skills & Employment.

Candidates complete simulated workplace challenges, get feedback against a published rubric and build a skill passport that links every score to evidence. Employers compare that evidence with a role's requirements.

## Run it

Needs Node 22.12 or newer (built with 24).

```bash
npm install --ignore-scripts
npm run dev
```

Open the printed URL, then press **Start 90-second demo** in the top bar.

For the presentation, use the production build (it also works with no internet):

```bash
npm run build
npm run preview
```

## Checks

```bash
npm run typecheck
npm run lint
npm test
```

## AI modes

| | Demo mode (default) | Live mode |
|---|---|---|
| Needs a key | No | Yes, in `.env` |
| Selections (technical, decision, risk) | Fixed rules | Fixed rules |
| Written answers (reasoning, communication) | Keyword and structure rules, **not AI** | Language model, validated |
| Challenge generation | Hand-written templates adapted to your inputs | Language model, validated |

To enable live mode, copy `.env.example` to `.env`, set `AI_PROVIDER` (`gemini` or `openai`), `AI_API_KEY` and `AI_MODEL`, then restart. The top bar shows which mode is active. The key stays in the Node server process. Any failed or invalid reply falls back to demo mode with a notice.

Live AI needs `npm run dev` or `npm run preview`. A static host serves demo mode only.

## Data

Everything is synthetic and stored in this browser's LocalStorage. In live mode, the written answers and scenario are sent to your chosen AI provider.

See [DEMO.md](DEMO.md) and [IMPLEMENTATION.md](IMPLEMENTATION.md).
