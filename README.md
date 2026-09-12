# Buy or Wait?

A financial decision agent that answers one question: can this user actually afford
what they're asking to buy right now, and if not, what's the safest way to get there?

It runs a deterministic cashflow simulation (balance, recurring bills, pending payments,
confirmed income, flexible spending) over a 60-day horizon, then optionally asks Gemini
to turn the numbers into a plain-English explanation — the underlying decision never
comes from the model, only the wording does.

## What it outputs

For every request:

- `amount_safe_to_pay` — max amount payable today without breaching the user's minimum balance buffer
- `affordability_status` — `affordable_now` / `affordable_with_plan` / `affordable_later` / `unaffordable`
- `recommended_payment_method` — `pay_in_full` / `installments` / `partial_payment` / `wait` / `do_not_proceed`
- `payment_plan` — dates + amounts
- `earliest_date_for_full_payment`
- `spending_changes_needed` — flexible expenses to cut, if any
- `decision_explanation`

## Running it locally

**Prerequisites:** Node.js 18+

```bash
npm install
```

Copy `.env.example` to `.env` and set `GEMINI_API_KEY` (optional — without it the app
falls back to the deterministic engine's own explanations, no AI enhancement).

```bash
npm run dev
```

Open http://localhost:3000.

## Project layout

- `src/utils/financialEngine.ts` — the actual decision engine (pure functions, no API calls)
- `server.ts` — Express API + Gemini calls for explanation text and receipt/image parsing
- `src/components/` — UI: advisor chat, batch evaluation, forecast chart, profile editor
- `src/data/sampleDataset.ts` — sample profiles/requests used for local testing

## Batch evaluation

`POST /api/batch-evaluate` runs the engine over `dataset/requests.csv`-style input and
returns `output.csv` plus accuracy metrics against any ground-truth labels included in
the CSV. This is what generates the submission CSV — see `BatchEvaluation.tsx` for the
UI wrapper around it.
