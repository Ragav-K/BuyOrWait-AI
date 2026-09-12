import { FinancialEvent } from './types';
import { RateIndex } from './currency';
import { addDays, daysBetween } from './dates';

export interface CashEvent {
  date: string;
  signedAmount: number; // + credit, - debit, already converted to home currency
  eventId: string;
  category: string;
  description: string;
  recurring: boolean;
  flexibility: FinancialEvent['flexibility'];
  minimumAllowedAmount: number | null; // home currency, only meaningful for recurring debits
}

export interface RecurringTemplate {
  groupKey: string; // "<category>::<direction>"
  representativeEventId: string; // most recent instance — used as the stop:/reduce_to: reference
  category: string;
  description: string;
  direction: 'credit' | 'debit';
  avgAmountHome: number; // smoothed monthly rate, in home currency
  cadenceDays: number;
  lastKnownDate: string; // latest real event in this group (historical or future) — projection starts after this
  flexibility: FinancialEvent['flexibility'];
  minimumAllowedAmount: number | null;
  currency: string;
}

function eligible(ev: FinancialEvent): boolean {
  if (ev.direction === 'non_cash') return false;
  if (ev.status === 'failed' || ev.status === 'cancelled' || ev.status === 'unrealized') return false;
  if (ev.direction === 'credit' && ev.status === 'pending') return false; // never count unsettled credits
  return true;
}

// financial_events.csv only ever gives one explicit forward-looking row (the next confirmed
// salary, if any) — everything else about the future is meant to be inferred from the historical
// pattern. But projecting *every* historical category forward over-forecasts wildly (see
// code/README.md): the dataset's own worked examples only expect income and the user's
// explicitly *protected* categories (financial_profiles.expense_categories_to_protect) to be
// extrapolated past the last known occurrence — everything else is treated as already absorbed
// into current_available_balance rather than a standing future commitment.
// Descriptions are per-occurrence text ("August 2019 net salary", "September 2019 net salary", ...)
// so grouping is by category+direction; the monthly rate is a smoothed run-rate from settled
// history (>= 2 settled occurrences) since same-category spends (e.g. groceries) land on
// irregular days rather than one fixed date each month.
export function detectRecurringTemplates(
  rawEvents: FinancialEvent[],
  rateIndex: RateIndex,
  homeCurrency: string,
  allowCategory: (category: string, direction: 'credit' | 'debit') => boolean,
  overrides: Map<string, { amountHome: number }> = new Map()
): RecurringTemplate[] {
  const events = rawEvents.filter(eligible);
  const groups = new Map<string, FinancialEvent[]>();
  for (const ev of events) {
    if (ev.direction !== 'credit' && ev.direction !== 'debit') continue;
    if (!allowCategory(ev.category, ev.direction)) continue;
    const key = `${ev.category}::${ev.direction}`;
    const list = groups.get(key) || [];
    list.push(ev);
    groups.set(key, list);
  }

  const templates: RecurringTemplate[] = [];
  for (const [key, list] of groups) {
    const settled = list.filter((e) => e.status === 'settled').sort((a, b) => a.settlementDate.localeCompare(b.settlementDate));
    if (settled.length < 2) continue;

    const first = settled[0];
    const last = settled[settled.length - 1];
    // N occurrences span only N-1 gaps between first and last, not N — dividing the total by
    // spanDays/30 directly overcounts (badly so for small N); go through the average gap instead.
    const spanDays = Math.max(1, daysBetween(first.settlementDate, last.settlementDate));
    const avgGapDays = spanDays / Math.max(1, settled.length - 1);
    const totalHome = settled.reduce(
      (sum, e) => sum + convertSafe(rateIndex, e.amount ?? 0, e.currency, homeCurrency, e.settlementDate), 0
    );
    const monthlyAvg = overrides.get(key)?.amountHome ?? ((totalHome / settled.length) * (30 / avgGapDays));

    const allSorted = [...list].sort((a, b) => a.settlementDate.localeCompare(b.settlementDate));
    const mostRecent = allSorted[allSorted.length - 1];

    templates.push({
      groupKey: key,
      representativeEventId: mostRecent.eventId,
      category: mostRecent.category,
      description: mostRecent.description,
      direction: mostRecent.direction as 'credit' | 'debit',
      avgAmountHome: monthlyAvg,
      cadenceDays: 30,
      lastKnownDate: mostRecent.settlementDate,
      flexibility: mostRecent.flexibility,
      minimumAllowedAmount: mostRecent.minimumAllowedAmount,
      currency: mostRecent.currency,
    });
  }
  return templates;
}

// Individual (non-recurring) cash events: anything not swallowed into a recurring category
// template — explicit scheduled/pending entries dated within the forecast window. These are
// listed as-is (real amount, real date) even for categories that also have a recurring
// template, since the template's projection only starts after this event's date.
export function oneOffCashEvents(
  events: FinancialEvent[],
  fromDate: string,
  toDate: string
): FinancialEvent[] {
  const superseded = new Set<string>();
  for (const ev of events) if (ev.linkedEventId) superseded.add(ev.linkedEventId);

  return events.filter((ev) => {
    if (!eligible(ev)) return false;
    if (superseded.has(ev.eventId)) return false; // a later linked record supersedes this one
    if (ev.status === 'settled') return false; // already reflected in current_available_balance
    if (ev.settlementDate < fromDate || ev.settlementDate > toDate) return false;
    return ev.status === 'pending' || ev.status === 'scheduled';
  });
}

export function projectTemplateOccurrences(t: RecurringTemplate, fromDate: string, toDate: string): string[] {
  const dates: string[] = [];
  let next = addDays(t.lastKnownDate, t.cadenceDays);
  let guard = 0;
  while (next < fromDate && guard < 500) {
    next = addDays(next, t.cadenceDays);
    guard++;
  }
  guard = 0;
  while (next <= toDate && guard < 200) {
    dates.push(next);
    next = addDays(next, t.cadenceDays);
    guard++;
  }
  return dates;
}

export function buildCashEvents(
  events: FinancialEvent[],
  rateIndex: RateIndex,
  homeCurrency: string,
  fromDate: string,
  toDate: string,
  allowCategory: (category: string, direction: 'credit' | 'debit') => boolean,
  recurringOverrides: Map<string, { amountHome: number }> = new Map(),
  stoppedGroupKeys: Set<string> = new Set(),
  reducedGroupAmounts: Map<string, number> = new Map()
): { cashEvents: CashEvent[]; templates: RecurringTemplate[] } {
  const templates = detectRecurringTemplates(events, rateIndex, homeCurrency, allowCategory, recurringOverrides);
  const oneOffs = oneOffCashEvents(events, fromDate, toDate);

  const cashEvents: CashEvent[] = [];

  for (const ev of oneOffs) {
    const amountHome = convertSafe(rateIndex, ev.amount ?? 0, ev.currency, homeCurrency, ev.settlementDate);
    cashEvents.push({
      date: ev.settlementDate,
      signedAmount: ev.direction === 'credit' ? amountHome : -amountHome,
      eventId: ev.eventId,
      category: ev.category,
      description: ev.description,
      recurring: false,
      flexibility: ev.flexibility,
      minimumAllowedAmount: ev.minimumAllowedAmount,
    });
  }

  for (const t of templates) {
    if (stoppedGroupKeys.has(t.groupKey)) continue;
    const amountHome = reducedGroupAmounts.has(t.groupKey) ? reducedGroupAmounts.get(t.groupKey)! : t.avgAmountHome;
    const occurrences = projectTemplateOccurrences(t, fromDate, toDate);
    for (const date of occurrences) {
      cashEvents.push({
        date,
        signedAmount: t.direction === 'credit' ? amountHome : -amountHome,
        eventId: t.representativeEventId,
        category: t.category,
        description: t.description,
        recurring: true,
        flexibility: t.flexibility,
        minimumAllowedAmount: t.minimumAllowedAmount,
      });
    }
  }

  return { cashEvents, templates };
}

function convertSafe(rateIndex: RateIndex, amount: number, from: string, to: string, date: string): number {
  try {
    return rateIndex.convert(amount, from, to, date);
  } catch {
    return amount; // no rate path found — treat as already-comparable rather than drop it silently
  }
}
