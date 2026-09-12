# Token Usage & Cost Report

Generated from the run that produced `output.csv` (2026-09-12T16:49:54.129Z).

## Models

- Provider: Groq
- Text extraction (event/message amendments): `llama-3.3-70b-versatile`
- Vision extraction (blank-amount receipt/payslip images): `meta-llama/llama-4-scout-17b-16e-instruct`
- All affordability math (cashflow simulation, currency conversion, plan ranking) is deterministic TypeScript — no model calls.

## Per-model totals

| Model | Calls | Input tokens | Output tokens | Est. cost |
|---|---|---|---|---|
| (no calls made this run) | 0 | 0 | 0 | $0.0000 |

## Overall

| Metric | Value |
|---|---|
| Requests processed | 250 |
| Total calls | 0 |
| Total input tokens | 0 |
| Total output tokens | 0 |
| Total tokens | 0 |
| Avg tokens / request | 0 |
| Avg tokens / call | 0 |
| Estimated total cost | $0.0000 |
| Estimated cost / request | $0.000000 |

Results are cached under `code/.cache/` (image OCR and message-amendment extractions), so re-running `npx tsx code/main.ts` after the first successful pass makes 0 additional API calls.
