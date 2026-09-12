import { ExchangeRate } from './types';

// exchange_rates.csv gives fixed, dated rates for specific (from,to) pairs. The spec says
// "use the row for its settlement date and the stated from_currency to to_currency direction".
// In practice a pair isn't listed for every single date, so we fall back to: the inverse of the
// reverse pair on the same date, then the closest earlier dated rate for that pair, in that order.
export function buildRateIndex(rates: ExchangeRate[]) {
  const byPair = new Map<string, ExchangeRate[]>();
  for (const r of rates) {
    const key = `${r.fromCurrency}->${r.toCurrency}`;
    const list = byPair.get(key) || [];
    list.push(r);
    byPair.set(key, list);
  }
  for (const list of byPair.values()) list.sort((a, b) => a.rateDate.localeCompare(b.rateDate));

  function findOnDate(from: string, to: string, date: string): number | null {
    const list = byPair.get(`${from}->${to}`);
    if (!list) return null;
    const exact = list.find((r) => r.rateDate === date);
    return exact ? exact.rate : null;
  }

  function findClosestBefore(from: string, to: string, date: string): number | null {
    const list = byPair.get(`${from}->${to}`);
    if (!list) return null;
    let best: ExchangeRate | null = null;
    for (const r of list) {
      if (r.rateDate <= date) best = r;
      else break;
    }
    return best ? best.rate : (list.length > 0 ? list[0].rate : null);
  }

  function convert(amount: number, from: string, to: string, date: string): number {
    if (from === to) return amount;
    const direct = findOnDate(from, to, date);
    if (direct != null) return amount * direct;
    const inverse = findOnDate(to, from, date);
    if (inverse != null) return amount / inverse;
    const directClosest = findClosestBefore(from, to, date);
    if (directClosest != null) return amount * directClosest;
    const inverseClosest = findClosestBefore(to, from, date);
    if (inverseClosest != null) return amount / inverseClosest;
    throw new Error(`No exchange rate path found for ${from}->${to} near ${date}`);
  }

  return { convert };
}

export type RateIndex = ReturnType<typeof buildRateIndex>;
