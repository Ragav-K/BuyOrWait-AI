// Scores our engine's output against dataset/sample_requests.csv, the 25 publicly-solved
// examples. Not used to tune against the hidden 251-row set — it's a sanity check that the
// engine's rule interpretation matches the intended decision style before the full run.
// Run with: npx tsx code/evaluation/evaluate.ts
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseCsv } from '../lib/csv';
import { loadDataset } from '../lib/loadData';
import { buildRateIndex } from '../lib/currency';
import { decide } from '../lib/engine';
import { resolveBlankAmounts, resolveEventAmendments, resolveRecurringAmendments, applyAmendments } from '../lib/evidence';
import { GeminiUsageTracker } from '../lib/gemini';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..', '..');
const datasetDir = path.join(repoRoot, 'dataset');

async function main() {
  const ds = loadDataset(datasetDir);
  const rateIndex = buildRateIndex(ds.rates);
  const tracker = new GeminiUsageTracker();

  await resolveBlankAmounts(ds, tracker, path.join(__dirname, '..', '.cache'));
  const amendments = await resolveEventAmendments(ds, tracker, path.join(__dirname, '..', '.cache'));
  const recurringOverridesByUser = await resolveRecurringAmendments(ds, rateIndex, tracker, path.join(__dirname, '..', '.cache'));

  const samples = parseCsv(fs.readFileSync(path.join(datasetDir, 'sample_requests.csv'), 'utf8'));

  let statusMatch = 0, methodMatch = 0, safeAmountClose = 0, planMatch = 0;
  const mismatches: string[] = [];

  for (const s of samples) {
    // sample_requests.csv uses its own request_01..25 ids, disjoint from requests.csv —
    // build the request straight from this row rather than looking it up in ds.requests.
    const request = {
      requestId: s.request_id,
      userId: s.user_id,
      requestDate: s.request_date,
      requestType: s.request_type as any,
      requestedAmount: Number(s.requested_amount),
      desiredCompletionDate: s.desired_completion_date,
      allowsPartialPayment: s.allows_partial_payment === 'true',
      requestText: s.request_text,
    };
    if (!ds.profiles.has(request.userId)) continue;
    const rawEvents = ds.eventsByUser.get(request.userId) || [];
    const events = applyAmendments(rawEvents, amendments).filter((ev) => ev.amount !== null);
    const overrides = recurringOverridesByUser.get(request.userId) || new Map();
    const decision = decide(ds, rateIndex, request, events, overrides);

    const expectedStatus = s.affordability_status;
    const expectedMethod = s.recommended_payment_method;
    const expectedSafe = Number(s.amount_safe_to_pay);
    const expectedPlan = s.payment_plan;

    const gotStatus = decision.affordabilityStatus;
    const gotMethod = decision.recommendedPaymentMethod;
    const gotSafe = decision.amountSafeToPay;
    const gotPlan = decision.paymentPlan.length
      ? decision.paymentPlan.map((p) => `${p.date}:${Math.round(p.amount * 100) / 100}`).join('|')
      : 'none';

    const statusOk = gotStatus === expectedStatus;
    const methodOk = gotMethod === expectedMethod;
    const safeOk = Math.abs(gotSafe - expectedSafe) <= Math.max(1, expectedSafe * 0.02);
    const planOk = gotPlan === expectedPlan;

    if (statusOk) statusMatch++;
    if (methodOk) methodMatch++;
    if (safeOk) safeAmountClose++;
    if (planOk) planMatch++;

    if (!statusOk || !methodOk) {
      mismatches.push(
        `${s.request_id}: expected [${expectedStatus}/${expectedMethod}] safe=${expectedSafe} plan=${expectedPlan}\n` +
        `${' '.repeat(s.request_id.length + 2)}got      [${gotStatus}/${gotMethod}] safe=${gotSafe} plan=${gotPlan}`
      );
    }
  }

  const n = samples.length;
  console.log(`\nSample evaluation (${n} labeled requests):`);
  console.log(`  affordability_status match: ${statusMatch}/${n} (${pct(statusMatch, n)})`);
  console.log(`  recommended_payment_method match: ${methodMatch}/${n} (${pct(methodMatch, n)})`);
  console.log(`  amount_safe_to_pay within 2%: ${safeAmountClose}/${n} (${pct(safeAmountClose, n)})`);
  console.log(`  exact payment_plan match: ${planMatch}/${n} (${pct(planMatch, n)})`);

  if (mismatches.length) {
    console.log(`\nMismatches:\n${mismatches.join('\n')}`);
  }
}

function pct(a: number, b: number): string {
  return `${((a / b) * 100).toFixed(0)}%`;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
