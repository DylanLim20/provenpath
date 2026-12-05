# 90-second walkthrough

**Before you start:** `npm run build && npm run preview`, open the URL, press **Reset demo**. Use a window at least 1280 px wide. Keep a screen recording as backup.

| Time | Do | Say |
|---|---|---|
| 0:00 | Landing page | "Many Malaysian graduates and career switchers can do the work but have no job history to prove it. A certificate says you attended. ProvenPath shows how you think." |
| 0:10 | **Start 90-second demo** | "This is Aina, a sample candidate. The data is synthetic and labelled." |
| 0:15 | **Start challenge** | "She is a SOC analyst. Finance reports a payroll email." |
| 0:20 | Flag the sender address, **Inspect link destination**, flag it, open **Headers** | "She investigates real evidence. Nothing tells her which items matter." |
| 0:35 | **Fill sample answers**, scroll to the review, **Submit for assessment**, **Submit now** | "To save time I'm using prepared answers. She classifies, chooses actions and writes a report." |
| 0:48 | Results | "Every criterion shows its method and quotes her own words. It also says what she missed: checking the logs." |
| 1:02 | **View skill passport**, click an evidence link | "Each skill opens the work behind it, and it is clearly marked as not verified." |
| 1:12 | Switch to **Employer** | "An SME sees evidence against its role, not a CV. Nobody is auto-rejected." |
| 1:18 | **Compare** on Aina and one other, open **Compare** | "Side by side, with what to ask at interview." |
| 1:30 | Close | "Prove your skills, not just your qualifications." |

## For the 3-minute pitch and Q&A

- **Where is the AI?** Say which mode is on. In demo mode the written scoring is rules, not a model. Add a key before judging if you can, and rehearse once with it.
- **Can candidates game it?** Selections are rule-scored, so text cannot change them. In live mode, model output is bounded and quotes that the candidate never wrote are dropped. Keyword scoring in demo mode can be gamed.
- **Prompt injection?** Candidate text is sent as data, never as instructions, and instruction-like text is flagged to reviewers. This reduces the risk; it does not remove it.
- **Is the score valid?** Not yet validated. Next step is a pilot comparing scores with reviewers' ratings.
- **Business model (proposal, untested):** free for candidates; employers pay per role or by subscription; universities and training providers pay for cohorts.
