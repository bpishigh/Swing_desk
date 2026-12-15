// MOMPROFIT paper book (rule from docs/replay/COMBO-2-PREREG.md, C-291; forward book C-292). Pure: data in, orders out.
// Monthly (first session of a month, and once at the start). Pool = the top-500 list names with a 12-1 momentum and a latest-quarter profit-before-tax growth (same quarter a year earlier, positive base).
// A name fires when it is in the top third of the pool on both. Each month's fired names are bought equal weight with a tranche of 1/12 of the book and sold 252 sessions after entry
// (the study held each start month's basket for 12 months; start months overlap, so about twelve tranches are held at once). A name already held is not bought again.
// Known differences from the study, disclosed in the rule row: fills at the next open (house rule C-139); pools are the liquid top 500, not the study's scored population; 252 sessions stand in for 12 months;
// the technical population needed all five technical parts in the study, here only momentum is required; the book builds up over its first 12 months, so cash weighs on early comparisons.
import { isMonthStart, type Name, type Orders, type Ser } from './first-wave.ts';
import type { Buy, BookState } from './stock-book.ts';
import type { Features } from './fundamentals-asof.ts';
import { pct } from './batch-a.ts';
export const MP = { top: 2 / 3, hold: 252, tranche: 1 / 12, minPool: 100, minValid: 240 };
export interface MPCtx { el: Name[]; series: Map<string, Ser>; t: number; dates: string[]; held: Set<string>; fund: Record<string, Features>; st: BookState }
export function momProfitFired(x: MPCtx): Array<Name & { mom: number; g: number }> {
  const rows: Array<Name & { mom: number; g: number }> = [];
  for (const n of x.el) { const c = x.series.get(n.sym)?.c, f = x.fund[n.sym]; if (!c || !f || x.t < 252 || !(c[x.t - 21] > 0) || !(c[x.t - 252] > 0)) continue;
    const g = f.qyoy?.pbtPre; if (g == null || !Number.isFinite(g)) continue; let valid = 0; for (let i = x.t - 251; i <= x.t; i++) if (c[i] > 0) valid++; if (valid < MP.minValid) continue;
    rows.push({ ...n, mom: c[x.t - 21] / c[x.t - 252] - 1, g }); }
  if (rows.length < MP.minPool) return [];
  const mp = rows.map((r) => r.mom), gp = rows.map((r) => r.g);
  return rows.filter((r) => pct(mp, r.mom) >= MP.top && pct(gp, r.g) >= MP.top).sort((a, b) => (a.sym < b.sym ? -1 : 1));
}
export function momProfit(x: MPCtx, o: { started: boolean }): Orders | null {
  const sells: string[] = []; for (const [sym, p] of Object.entries(x.st.pos)) { const i = x.dates.indexOf(p.entryDate); if (i >= 0 && x.t - i + 1 >= MP.hold) sells.push(sym); }
  const review = isMonthStart(x.dates, x.t) || (!o.started && x.held.size === 0), buys: Buy[] = [];
  if (review) { const fired = momProfitFired(x).filter((r) => !x.held.has(r.sym)); for (const r of fired) buys.push({ sym: r.sym, value: r.value, stop: 1, w: MP.tranche / fired.length }); }
  return buys.length || sells.length ? { buys, sells } : null;
}
