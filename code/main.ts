// Entry point: reads dataset/, runs the decision engine over every row in requests.csv,
// writes output.csv at the repo root. Run with: npx tsx code/main.ts
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadDataset } from './lib/loadData';
import { buildRateIndex } from './lib/currency';
import { decide } from './lib/engine';
import { resolveBlankAmounts, resolveEventAmendments, resolveRecurringAmendments, applyAmendments } from './lib/evidence';
import { hasApiKey, MODELS_USED, UsageTracker } from './lib/llm';
import { toCsv } from './lib/csv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');
const datasetDir = path.join(repoRoot, 'dataset');
const cacheDir = path.join(__dirname, '.cache');

async function main() {
  const started = Date.now();
  const ds = loadDataset(datasetDir);
  const rateIndex = buildRateIndex(ds.rates);
  const tracker = new UsageTracker();

  console.log(hasApiKey()
    ? 'GROQ_API_KEY found — resolving image/message evidence.'
    : 'No GROQ_API_KEY — skipping blank-amount images and message amendments (conservative fallback).');

  const { resolved, skipped } = await resolveBlankAmounts(ds, tracker, cacheDir);
  console.log(`Blank-amount events: ${resolved} resolved from images, ${skipped.length} skipped.`);

  const amendments = await resolveEventAmendments(ds, tracker, cacheDir);
  const realAmendments = [...amendments.values()].filter((a) => a.action !== 'no_change').length;
  console.log(`Event amendments from messages: ${realAmendments} of ${amendments.size} linked messages changed something.`);

  const recurringOverridesByUser = await resolveRecurringAmendments(ds, rateIndex, tracker, cacheDir);
  console.log(`Recurring-rate overrides from unlinked messages: ${[...recurringOverridesByUser.values()].reduce((s, m) => s + m.size, 0)} applied.`);

  const rows: Record<string, string | number>[] = [];
  let errors = 0;

  for (const request of ds.requests) {
    const rawEvents = ds.eventsByUser.get(request.userId) || [];
    const events = applyAmendments(rawEvents, amendments)
      .filter((ev) => ev.amount !== null); // still-unresolved blank amounts are excluded, never treated as zero
    const overrides = recurringOverridesByUser.get(request.userId) || new Map();

    try {
      const decision = decide(ds, rateIndex, request, events, overrides);
      rows.push({
        request_id: decision.requestId,
        amount_safe_to_pay: round2(decision.amountSafeToPay),
        affordability_status: decision.affordabilityStatus,
        recommended_payment_method: decision.recommendedPaymentMethod,
        payment_plan: decision.paymentPlan.length
          ? decision.paymentPlan.map((p) => `${p.date}:${round2(p.amount)}`).join('|')
          : 'none',
        earliest_date_for_full_payment: decision.earliestDateForFullPayment,
        spending_changes_needed: decision.spendingChangesNeeded.length
          ? decision.spendingChangesNeeded.join('|')
          : 'none',
        decision_explanation: decision.decisionExplanation,
      });
    } catch (err) {
      errors++;
      console.error(`Failed on ${request.requestId}:`, (err as any)?.message || err);
      rows.push({
        request_id: request.requestId,
        amount_safe_to_pay: 0,
        affordability_status: 'not_affordable',
        recommended_payment_method: 'not_recommended',
        payment_plan: 'none',
        earliest_date_for_full_payment: '',
        spending_changes_needed: 'none',
        decision_explanation: 'Could not evaluate this request due to an internal error — treated conservatively as not affordable.',
      });
    }
  }

  const headers = [
    'request_id', 'amount_safe_to_pay', 'affordability_status', 'recommended_payment_method',
    'payment_plan', 'earliest_date_for_full_payment', 'spending_changes_needed', 'decision_explanation',
  ];
  fs.writeFileSync(path.join(repoRoot, 'output.csv'), toCsv(headers, rows));

  const elapsedSec = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`Wrote output.csv with ${rows.length} rows (${errors} fell back to not_recommended) in ${elapsedSec}s.`);

  writeUsageReport(repoRoot, tracker, rows.length);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// Per-million-token pricing per Groq's published rates at the time this was written —
// used only for the cost estimate below, not for anything the decision engine relies on.
const PRICING_PER_M: Record<string, { input: number; output: number }> = {
  'qwen/qwen3.8-27b': { input: 0.29, output: 0.59 }, // Groq's Qwen3 32B-tier rate
  'meta-llama/llama-4-scout-17b-16e-instruct': { input: 0.11, output: 0.34 },
};

function writeUsageReport(repoRoot: string, tracker: UsageTracker, requestCount: number) {
  const { calls, inputTokens, outputTokens, byModel } = tracker.totals;
  const totalTokens = inputTokens + outputTokens;

  let totalCost = 0;
  const perModelRows = Object.entries(byModel).map(([model, u]) => {
    const rate = PRICING_PER_M[model] || { input: 0, output: 0 };
    const cost = (u.inputTokens / 1_000_000) * rate.input + (u.outputTokens / 1_000_000) * rate.output;
    totalCost += cost;
    return `| \`${model}\` | ${u.calls} | ${u.inputTokens.toLocaleString('en-US')} | ${u.outputTokens.toLocaleString('en-US')} | $${cost.toFixed(4)} |`;
  });

  const md = `# Token Usage & Cost Report

Generated from the run that produced \`output.csv\` (${new Date().toISOString()}).

## Models

- Provider: Groq
- Text extraction (event/message amendments): \`${MODELS_USED.text}\`
- Vision extraction (blank-amount receipt/payslip images): \`${MODELS_USED.vision}\`
- All affordability math (cashflow simulation, currency conversion, plan ranking) is deterministic TypeScript — no model calls.

## Per-model totals

| Model | Calls | Input tokens | Output tokens | Est. cost |
|---|---|---|---|---|
${perModelRows.length ? perModelRows.join('\n') : '| (no calls made this run) | 0 | 0 | 0 | $0.0000 |'}

## Overall

| Metric | Value |
|---|---|
| Requests processed | ${requestCount} |
| Total calls | ${calls} |
| Total input tokens | ${inputTokens.toLocaleString('en-US')} |
| Total output tokens | ${outputTokens.toLocaleString('en-US')} |
| Total tokens | ${totalTokens.toLocaleString('en-US')} |
| Avg tokens / request | ${requestCount ? Math.round(totalTokens / requestCount) : 0} |
| Avg tokens / call | ${calls ? Math.round(totalTokens / calls) : 0} |
| Estimated total cost | $${totalCost.toFixed(4)} |
| Estimated cost / request | $${requestCount ? (totalCost / requestCount).toFixed(6) : '0.000000'} |

Results are cached under \`code/.cache/\` (image OCR and message-amendment extractions), so re-running \`npx tsx code/main.ts\` after the first successful pass makes 0 additional API calls.
`;
  fs.mkdirSync(path.join(repoRoot, 'code', 'evaluation'), { recursive: true });
  fs.writeFileSync(path.join(repoRoot, 'code', 'evaluation', 'usage_report.md'), md);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
