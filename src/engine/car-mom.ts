// CARMOM paper book (rule from docs/replay/EARNMOM-PREREG.md, C-293; forward book C-294). Pure: data in, orders out.
// Monthly (first session of a month, and once at the start). Pool = top-500 list names with a 12-1 momentum and a market-adjusted 3-day reaction to their latest results
// (sum of the stock's daily returns on the announcement session minus 1, the session and plus 1, each less the equal-weight mean daily return of all stored stocks; the window must have ended
// by the review close and the announcement must be at most 63 sessions old). A name fires when it is in the top third of the pool on both. Each month's fired names are bought equal weight with a
// tranche of 1/6 of the book and sold 126 sessions after entry (the study held each start month's basket for 6 months). A name already held is not bought again.
// Differences from the study, disclosed in the rule row: the announcement date is the latest filing's timestamp in the company-figures table (a revised filing moves it to the revision date; the study
// used the first non-revision date); fills at the next open (C-139); 126 sessions stand in for 6 months; the book builds up over its first 6 months, so cash weighs on early comparisons.
import { isMonthStart, type Name, type Orders, type Ser } from './first-wave.ts';
import type { Buy, BookState } from './stock-book.ts';
import type { Features } from './fundamentals-asof.ts';
import { pct } from './batch-a.ts';
export const CM = { top: 2 / 3, hold: 126, tranche: 1 / 6, minPool: 50, minValid: 240, maxAge: 63 };
export interface CMCtx { el: Name[]; series: Map<string, Ser>; t: number; dates: string[]; held: Set<string>; fund: Record<string, Features>; st: BookState }
const firstGE = (arr: string[], x: string): number => { let lo = 0, hi = arr.length - 1, r = arr.length; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] >= x) { r = m; hi = m - 1; } else lo = m + 1; } return r; };
export function carMomFired(x: CMCtx): Array<Name & { mom: number; car: number }> {
  const ew = new Map<number, number>(), ewR = (k: number): number => { const h = ew.get(k); if (h != null) return h; let s = 0, n = 0; for (const [, v] of x.series) { const c = v.c; if (c[k] > 0 && c[k - 1] > 0) { const r = c[k] / c[k - 1] - 1; if (Math.abs(r) < 0.5) { s += r; n++; } } } const m = n > 50 ? s / n : 0; ew.set(k, m); return m; };
  const rows: Array<Name & { mom: number; car: number }> = [];
  for (const n of x.el) { const c = x.series.get(n.sym)?.c, f = x.fund[n.sym], a = f?.asOf; if (!c || !a || x.t < 252 || !(c[x.t - 21] > 0) || !(c[x.t - 252] > 0)) continue;
    let valid = 0; for (let i = x.t - 251; i <= x.t; i++) if (c[i] > 0) valid++; if (valid < CM.minValid) continue;
    const idx = firstGE(x.dates, a.slice(0, 10)); if (idx < 3 || idx + 1 > x.t || x.t - (idx + 1) > CM.maxAge) continue;
    let s = 0, bad = false; for (let k = idx - 1; k <= idx + 1; k++) { if (!(c[k] > 0) || !(c[k - 1] > 0)) { bad = true; break; } s += c[k] / c[k - 1] - 1 - ewR(k); } if (bad) continue;
    rows.push({ ...n, mom: c[x.t - 21] / c[x.t - 252] - 1, car: s }); }
  if (rows.length < CM.minPool) return [];
  const mp = rows.map((r) => r.mom), cp = rows.map((r) => r.car);
  return rows.filter((r) => pct(mp, r.mom) >= CM.top && pct(cp, r.car) >= CM.top).sort((a, b) => (a.sym < b.sym ? -1 : 1));
}
export function carMom(x: CMCtx, o: { started: boolean }): Orders | null {
  const sells: string[] = []; for (const [sym, p] of Object.entries(x.st.pos)) { const i = x.dates.indexOf(p.entryDate); if (i >= 0 && x.t - i + 1 >= CM.hold) sells.push(sym); }
  const review = isMonthStart(x.dates, x.t) || (!o.started && x.held.size === 0), buys: Buy[] = [];
  if (review) { const fired = carMomFired(x).filter((r) => !x.held.has(r.sym)); for (const r of fired) buys.push({ sym: r.sym, value: r.value, stop: 1, w: CM.tranche / fired.length }); }
  return buys.length || sells.length ? { buys, sells } : null;
}
