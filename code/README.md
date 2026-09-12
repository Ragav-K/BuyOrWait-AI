# Solver

The actual submission entry point. Reads `dataset/`, writes `output.csv` at the repo root.

```bash
npm install
npx tsx code/main.ts
```

Optional: set `GROQ_API_KEY` in `.env` (repo root) first — without it, the two evidence
steps below are skipped and fall back conservatively (see "Without an API key").

```bash
npx tsx code/evaluation/evaluate.ts   # scores against the 25 solved dataset/sample_requests.csv
npx tsx code/package-submission.ts    # writes code.zip (this dir + src/ + top-level project files, no dataset/node_modules)
```

## How it works

- `lib/loadData.ts` — parses and joins all 8 `dataset/*.csv` files by `user_id` / `request_id`.
- `lib/currency.ts` — converts every amount into the user's `home_currency` via `exchange_rates.csv`
  (exact date+pair match, falling back to the inverse pair or the closest earlier dated rate).
- `lib/evidence.ts` — calls Groq's chat completions API for each piece of evidence:
  - **blank-amount events** (`financial_events.csv` rows with no `amount`): OCR the linked
    `dataset/media/images/<image_id>.png`.
  - **event-amending messages** (`messages.csv` rows with `related_event_id`): asks the model
    to describe the amendment (cancel / amend amount / reschedule / confirm / unrelated) —
    the amendment is then applied by our own code, never by trusting the message's own wording.
  - unlinked messages from an employer/financial-service/provider are also checked for a change
    to a *recurring* rate (a raise, a fee change) and used to override the projected monthly rate,
    never to fabricate a new expense category.
  All three are cached in `code/.cache/*.json`, so a re-run makes 0 further API calls.
- `lib/cashflow.ts` + `lib/engine.ts` — the actual decision engine (deterministic, no model calls):
  builds a 90-day cash forecast per request, computes `amount_safe_to_pay` and
  `earliest_date_for_full_payment`, generates every eligible payment-method candidate (full
  payment, wait, partial payment, each supplied installment option — with and without permitted
  spending cuts), and ranks them by the six-level tie-break in `problem_statement.md`.

## Modeling choice: what gets forecast forward

`financial_events.csv` only ever states one explicit forward-looking fact per user — the next
confirmed salary, if given — not a run of future recurring bills. Reproducing the dataset's own
worked examples (`dataset/sample_requests.csv`) only lines up when the forecast extrapolates:

- **income**, and
- the user's explicitly **protected** categories (`financial_profiles.expense_categories_to_protect`)

past their last known occurrence (smoothed to a monthly run-rate from settled history, since
same-category spends land on irregular days rather than one fixed date). Every other category
is treated as already absorbed into `current_available_balance` rather than a standing future
commitment, and is only added to the forecast when a specific future-dated row exists in
`financial_events.csv`. This is a real modeling decision, not an oversight — see the comment
above `detectRecurringTemplates` in `lib/cashflow.ts`.

## Without an API key (or without vision access)

- Blank-amount events are excluded from the forecast (never treated as zero, per the spec) —
  `main.ts` logs how many.
- Event-amending messages and recurring-rate messages are skipped; the underlying event or
  historical rate is used as-is.

This also covers the case actually hit while building this: the Groq key used for the
submission run had no reachable vision model (the current gated ones 404, the older
`llama-3.2-*-vision-preview` ones are decommissioned) — see `code/evaluation/usage_report.md`
for exactly what that run resolved and what it fell back on. Text extraction (event
amendments, recurring-rate overrides) worked normally on the same key.

The engine still runs and produces a complete, bounds-valid `output.csv` either way — evidence
resolution only refines individual requests, it isn't required for the pipeline to work
end-to-end.

## Known limitations

- Recurrence is detected by category + direction pattern-matching on settled history, not by
  a labeled ground truth — it can miss a genuinely recurring category with irregular spacing,
  or extrapolate a category that was actually a one-off cluster.
- Investment lifecycle chains (`linked_event_id` across `investment_purchase` /
  `investment_valuation` / `investment_sale`) are handled by the general supersede rule (a
  linked-to event is dropped once something newer references it), not bespoke investment logic.
- `spending_changes_needed` picks flexible categories by projected monthly savings, greedily,
  up to 3 — it isn't an exhaustive search over combinations.
