# Buy or Wait?

A financial decision agent, built for the HackerRank Orchestrate "Buy or Wait?" challenge.
It answers one question: can this user actually afford what they're asking to buy right
now, and if not, what's the safest way to get there — given their real financial state
reconstructed from `dataset/`, not a simplified stand-in for it.

## Submission entry point

**`code/`** is the actual solution — a terminal-runnable TypeScript solver that reads
`dataset/*.csv` and `dataset/media/images/`, reconstructs each user's financial position
(multi-currency, recurring vs one-time events, message/image evidence), and writes
`output.csv` at the repo root. See **[code/README.md](code/README.md)** for how it works,
what it assumes, and its known limitations.

```bash
npm install
npx tsx code/main.ts               # writes output.csv
npx tsx code/evaluation/evaluate.ts   # scores against the 25 solved sample requests
```

## The React app

`src/` and `server.ts` are a separate, earlier demo UI (advisor chat, forecast charts,
profile editor) built against a simplified, self-contained financial model — it predates
pulling in the real `dataset/` and isn't what generates the submission. Kept as a visual
companion; not required to run the solver above.

```bash
npm run dev   # http://localhost:3000
```

Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to enable the solver's image/message
evidence steps and the app's AI-enhanced explanations — both work without it, just more
conservatively (see code/README.md).
