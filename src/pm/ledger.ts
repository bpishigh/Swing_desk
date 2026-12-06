// Per-account FIFO replay (tax view): lots, realised sales with holding period, and breaks (sells with no matching buy).
// Breaks are never filled with an invented cost: the resolver (design 7.3) closes them from dated, sourced records.
import type { Trade } from './reader.ts';

export interface Lot { key: string; date: string; qty: number; unitCost: number; source: Trade }
export interface Realised { key: string; buyDate: string; sellDate: string; qty: number; cost: number; proceeds: number; gain: number; days: number; long: boolean | null }
export interface Break { key: string; instrument: string; date: string; qty: number; proceeds: number }
export interface Replay { open: Lot[]; realised: Realised[]; breaks: Break[]; applied: string[] }

// Corporate events, applied on their ex-date before that day's trades. Each carries the record it rests on.
export type CorpEvent = { date: string; source: string; estimate?: boolean } & (
  | { type: 'split'; key: string; ratio: number }                                   // new shares per old; cost spread, holding period unchanged
  | { type: 'bonus'; key: string; num: number; den: number }                        // num bonus shares per den held; nil cost, holding from `date`
  | { type: 'demerger'; parent: string; child: string; ratio: number; costPct: number; floorTotal?: boolean } // child shares per parent; costPct of parent cost moves; holding period inherited
  | { type: 'rename'; from: string; to: string }
  | { type: 'grant'; key: string; qty: number; unitCost: number; instrument?: string }  // IPO allotment or rights shares: dated, sourced, cost explicit
);

const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
/** Last date a holding bought on `buy` is still short-term: the same calendar day 12 months on (24 months for 730 days), clamped to month end (29 Feb becomes 28 Feb). Long-term means sold after that date ("more than 12 months").
 *  Counting 365 or 730 days is wrong by one day when the span contains a 29 February. A `longAfterDays` that is not 365 or 730 (for example the 1e9 "never long" marker) falls back to the day count. */
export function shortUntil(buy: string, longAfterDays: number): string {
  const months = longAfterDays === 365 ? 12 : longAfterDays === 730 ? 24 : null;
  if (months === null && longAfterDays > 1e6) return '9999-12-31';   // never long
  if (months === null) return new Date(Date.parse(buy) + longAfterDays * 86400000).toISOString().slice(0, 10);
  const [y, m, d] = buy.split('-').map(Number), ty = y + months / 12, last = new Date(Date.UTC(ty, m, 0)).getUTCDate();
  return `${ty}-${String(m).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}
export const heldLong = (buy: string, sell: string, longAfterDays: number): boolean => sell > shortUntil(buy, longAfterDays);
export const keyOf = (t: Trade) => t.isin || t.instrument.toUpperCase();

// `longAfterDays`: 365 for listed equity and equity funds (design section 7 rules table); null leaves the label unset.
export function replay(trades: Trade[], longAfterDays: number | null = 365, events: CorpEvent[] = []): Replay {
  const ordered = [...trades].sort((a, b) => a.date.localeCompare(b.date) || (a.side === b.side ? 0 : a.side === 'buy' ? -1 : 1) || a.time.localeCompare(b.time));
  const lots = new Map<string, Lot[]>(); const realised: Realised[] = []; const breaks: Break[] = []; const applied: string[] = [];
  const evs = [...events].sort((a, b) => a.date.localeCompare(b.date)); let ei = 0;
  const Q = (k: string) => lots.get(k) ?? lots.set(k, []).get(k)!;
  const mk = (k: string, date: string, qty: number, unitCost: number, instrument = k): Lot => ({ key: k, date, qty, unitCost, source: { instrument, isin: k, side: 'buy', qty, price: unitCost, value: qty * unitCost, date, time: '', exchange: '', orderId: '', tradeId: '', kind: 'stock' } });
  const apply = (e: CorpEvent) => {
    applied.push(`${e.date} ${e.type} ${JSON.stringify(e)}`);
    if (e.type === 'split') for (const l of Q(e.key)) { l.qty *= e.ratio; l.unitCost /= e.ratio; }
    else if (e.type === 'bonus') { const held = Q(e.key).reduce((a, l) => a + l.qty, 0); const n = Math.floor((held * e.num) / e.den); if (n > 0) Q(e.key).push(mk(e.key, e.date, n, 0)); }
    else if (e.type === 'demerger') {
      const ls = [...Q(e.parent)]; let frac = ls.map((l) => l.qty * e.ratio);
      if (e.floorTotal) { // swap with fractions paid in cash: whole shares on the holder's total, given to the oldest lots first by largest remainder
        let units = Math.floor(frac.reduce((a, x) => a + x, 0) + 1e-9); const base = frac.map(Math.floor); units -= base.reduce((a, x) => a + x, 0);
        const order = frac.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
        for (const [, i] of order) { if (units <= 0) break; base[i]++; units--; }
        frac = base;
      }
      ls.forEach((l, i) => { const cq = frac[i]; if (cq > 0) Q(e.child).push(mk(e.child, l.date, cq, (l.unitCost * l.qty * e.costPct) / cq)); l.unitCost *= 1 - e.costPct; if (e.costPct >= 1) l.qty = 0; });
      lots.set(e.parent, Q(e.parent).filter((l) => l.qty > 1e-9));
    }
    else if (e.type === 'rename') { const from = Q(e.from); lots.set(e.to, [...Q(e.to), ...from.map((l) => ({ ...l, key: e.to }))].sort((a, b) => a.date.localeCompare(b.date))); lots.set(e.from, []); }
    else if (e.type === 'grant') Q(e.key).push(mk(e.key, e.date, e.qty, e.unitCost, e.instrument));
  };
  for (const t of ordered) {
    while (ei < evs.length && evs[ei].date <= t.date) apply(evs[ei++]);
    const k = keyOf(t); const q = Q(k);
    if (t.side === 'buy') { q.push({ key: k, date: t.date, qty: t.qty, unitCost: t.price, source: t }); continue; }
    let left = t.qty;
    while (left > 1e-9 && q.length) {
      const lot = q[0]; const take = Math.min(lot.qty, left);
      const d = days(lot.date, t.date);
      realised.push({ key: k, buyDate: lot.date, sellDate: t.date, qty: take, cost: take * lot.unitCost, proceeds: take * t.price, gain: take * (t.price - lot.unitCost), days: d, long: longAfterDays === null ? null : heldLong(lot.date, t.date, longAfterDays) });
      lot.qty -= take; left -= take; if (lot.qty <= 1e-9) q.shift();
    }
    if (left > 1e-9) breaks.push({ key: k, instrument: t.instrument, date: t.date, qty: left, proceeds: left * t.price });
  }
  while (ei < evs.length) apply(evs[ei++]);
  return { open: [...lots.values()].flat(), realised, breaks, applied };
}
