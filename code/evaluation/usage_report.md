# Token Usage & Cost Report

Generated from the run that produced `output.csv` (2026-09-12T16:38:53.854Z).

## Model

- Provider: Google
- Model: `gemini-flash-latest`
- Used for: blank-amount image extraction (`dataset/images.csv` → `dataset/media/images/`) and event-amending message extraction (`dataset/messages.csv` rows with `related_event_id`). All affordability math (cashflow simulation, currency conversion, plan ranking) is deterministic TypeScript — no model calls.

## Totals

| Metric | Value |
|---|---|
| Requests processed | 250 |
| Gemini calls | 0 |
| Input tokens | 0 |
| Output tokens | 0 |
| Total tokens | 0 |
| Avg tokens / request | 0 |
| Avg tokens / Gemini call | 0 |
| Estimated cost | $0.0000 |
| Estimated cost / request | $0.000000 |

Results are cached under `code/.cache/` (image OCR and message-amendment extractions), so re-running `npx tsx code/main.ts` after the first successful pass makes 0 additional Gemini calls.
