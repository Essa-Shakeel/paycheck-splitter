// Splits one paycheck: fixed amounts come off first, percentages share what is left.
// No DOM access: unit-tested in Node.
import { round2, sum } from './fin.js';

/** Pay periods per year. */
export const FREQ = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };

/**
 * buckets: [{ name, type: 'fixed' | 'percent', amount }]
 * fixed: dollars per paycheck. percent: share of the pay left after the fixed buckets (50 means 50%).
 * Bad or negative numbers count as zero, so the result never holds NaN.
 */
export function splitPaycheck(net, freq, buckets) {
  const pay = Math.max(0, Number(net) || 0);
  const periods = FREQ[freq] ?? FREQ.biweekly;
  const list = (buckets || []).map((b) => ({
    name: String(b?.name ?? '').trim() || 'Untitled',
    type: b?.type === 'percent' ? 'percent' : 'fixed',
    amount: Math.max(0, Number(b?.amount) || 0),
  }));
  const fixedTotal = round2(sum(list.filter((b) => b.type === 'fixed').map((b) => b.amount)));
  // Fixed buckets larger than the pay leave nothing to split.
  const remainder = Math.max(0, round2(pay - fixedTotal));
  const rows = list.map((b) => {
    const perPaycheck = b.type === 'fixed' ? b.amount : round2(remainder * b.amount / 100);
    // Monthly is the paycheck times pay periods, spread over 12 months.
    return { name: b.name, type: b.type, perPaycheck, monthly: perPaycheck * periods / 12, yearly: perPaycheck * periods };
  });
  const pctTotal = round2(sum(list.filter((b) => b.type === 'percent').map((b) => b.amount)));
  const allocated = sum(rows.map((r) => r.perPaycheck));
  const leftover = Math.max(0, round2(pay - allocated));
  let warning = '';
  if (fixedTotal > pay) warning = 'Fixed buckets add up to more than this paycheck.';
  else if (list.some((b) => b.type === 'percent') && pctTotal !== 100) warning = `Percent buckets add up to ${pctTotal}%, not 100%.`;
  return { rows, periods, net: pay, fixedTotal, remainder, pctTotal, leftover, warning };
}
