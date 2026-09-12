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
import { GeminiUsageTracker } from './lib/gemini';
import { toCsv } from './lib/csv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');
const datasetDir = path.join(repoRoot, 'dataset');
const cacheDir = path.join(__dirname, '.cache');

async function main() {
  const started = Date.now();
  const ds = loadDataset(datasetDir);
  const rateIndex = buildRateIndex(ds.rates);
  const tracker = new GeminiUsageTracker();

  const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  console.log(hasKey ? 'GEMINI_API_KEY found — resolving image/message evidence.' : 'No GEMINI_API_KEY — skipping blank-amount images and message amendments (conservative fallback).');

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

function writeUsageReport(repoRoot: string, tracker: GeminiUsageTracker, requestCount: number) {
  const { calls, inputTokens, outputTokens } = tracker.totals;
  const totalTokens = inputTokens + outputTokens;
  // gemini-flash-latest pricing used for the estimate below (see code/README.md for the source/date checked)
  const inputRatePerM = 0.075;
  const outputRatePerM = 0.30;
  const cost = (inputTokens / 1_000_000) * inputRatePerM + (outputTokens / 1_000_000) * outputRatePerM;

  const md = `# Token Usage & Cost Report

Generated from the run that produced \`output.csv\` (${new Date().toISOString()}).

## Model

- Provider: Google
- Model: \`gemini-flash-latest\`
- Used for: blank-amount image extraction (\`dataset/images.csv\` → \`dataset/media/images/\`) and event-amending message extraction (\`dataset/messages.csv\` rows with \`related_event_id\`). All affordability math (cashflow simulation, currency conversion, plan ranking) is deterministic TypeScript — no model calls.

## Totals

| Metric | Value |
|---|---|
| Requests processed | ${requestCount} |
| Gemini calls | ${calls} |
| Input tokens | ${inputTokens.toLocaleString()} |
| Output tokens | ${outputTokens.toLocaleString()} |
| Total tokens | ${totalTokens.toLocaleString()} |
| Avg tokens / request | ${requestCount ? Math.round(totalTokens / requestCount) : 0} |
| Avg tokens / Gemini call | ${calls ? Math.round(totalTokens / calls) : 0} |
| Estimated cost | $${cost.toFixed(4)} |
| Estimated cost / request | $${requestCount ? (cost / requestCount).toFixed(6) : '0.000000'} |

Results are cached under \`code/.cache/\` (image OCR and message-amendment extractions), so re-running \`npx tsx code/main.ts\` after the first successful pass makes 0 additional Gemini calls.
`;
  fs.mkdirSync(path.join(repoRoot, 'code', 'evaluation'), { recursive: true });
  fs.writeFileSync(path.join(repoRoot, 'code', 'evaluation', 'usage_report.md'), md);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
