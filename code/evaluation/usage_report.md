# Token Usage & Cost Report

Generated from the run that produced `output.csv` (2026-09-12T17:21:05.070Z).

## Models

- Provider: Groq
- Text extraction (event/message amendments): `qwen/qwen3.8-27b`
- Vision extraction (blank-amount receipt/payslip images): `meta-llama/llama-4-scout-17b-16e-instruct`
- All affordability math (cashflow simulation, currency conversion, plan ranking) is deterministic TypeScript — no model calls.

## Per-model totals

| Model | Calls | Input tokens | Output tokens | Est. cost |
|---|---|---|---|---|
| `qwen/qwen3.8-27b` | 198 | 47,883 | 10,069 | $0.0198 |
| `meta-llama/llama-4-scout-17b-16e-instruct` | 0 (not available on this key — see "Without an API key" below) | 0 | 0 | $0.0000 |

## Overall

| Metric | Value |
|---|---|
| Requests processed | 250 |
| Total calls | 198 |
| Total input tokens | 47,883 |
| Total output tokens | 10,069 |
| Total tokens | 57,952 |
| Avg tokens / request | 232 |
| Avg tokens / call | 293 |
| Estimated total cost | $0.0198 |
| Estimated cost / request | $0.000079 |

Pricing: Groq's published per-million-token rates for `qwen/qwen3.8-27b` ($0.29 input / $0.59 output,
its Qwen3-32B-tier rate) and `meta-llama/llama-4-scout-17b-16e-instruct` ($0.11 input / $0.34 output),
checked 2026-09-12.

Results are cached under `code/.cache/` (image OCR and message-amendment extractions), so re-running `npx tsx code/main.ts` after the first successful pass makes 0 additional API calls.

## Without an API key (this run)

No vision-capable model was reachable on this Groq key — the current gated models
(`meta-llama/llama-4-scout-17b-16e-instruct`, `llama-4-maverick`) returned 404, and the older
`llama-3.2-*-vision-preview` models are decommissioned. All 16 blank-amount events were
excluded from the forecast rather than treated as zero, per the spec — see `code/README.md`.
Text extraction (event amendments, recurring-rate overrides) worked normally.
