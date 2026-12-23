// STACK paper book (rule in docs/replay/STACK-PREREG.md, C-296). Pure: data in, orders out.
// Monthly (first session of a month, and once at the start). Pool = top-500 list names with a full year of closes. Each name is counted against three signals that have a registered test behind them:
//   MOM  12-1 month momentum in the top third of the pool (momentum sleeve and books, C-129 to C-149);
//   CAR  the CARMOM signal tonight: top third on the market-adjusted 3-day reaction to the latest results AND on 12-1 momentum (C-293);
//   NH   a new high: the close equalled its own 252-session closing high on at least one of the last 21 sessions (a state version of the new-high leader events, C-257).
// A name fires when it is in at least two. Fired names not held are bought equal weight with a tranche of 1/6 of the book and sold 126 sessions after entry (as CARMOM), no stop.
// CAR implies MOM by construction (it needs the momentum top third), so a CAR name always counts two; the count therefore asks for CAR, or MOM together with NH. Disclosed in the pre-registration.
import { isMonthStart, type Name, type Orders, type Ser } from './first-wave.ts';
import type { Buy, BookState } from './stock-book.ts';
import type { Features } from './fundamentals-asof.ts';
import { pct } from './batch-a.ts';
import { carMomFired } from './car-mom.ts';
export const SK = { top: 2 / 3, hold: 126, tranche: 1 / 6, minPool: 100, minValid: 240, highWindow: 21, minCount: 2 };
export interface SKCtx { el: Name[]; series: Map<string, Ser>; t: number; dates: string[]; held: Set<string>; fund: Record<string, Features>; st: BookState }
export interface Stacked extends Name { count: number; mom: boolean; car: boolean; nh: boolean }
export function stackFired(x: SKCtx): Stacked[] {
  const { t } = x; if (t < 252 + SK.highWindow) return [];
  const rows: Array<Name & { m: number; nh: boolean }> = [];
  for (const n of x.el) { const c = x.series.get(n.sym)?.c; if (!c || !(c[t] > 0) || !(c[t - 21] > 0) || !(c[t - 252] > 0)) continue;
    let valid = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0) valid++; if (valid < SK.minValid) continue;
    let nh = false; for (let k = t - SK.highWindow + 1; k <= t && !nh; k++) { if (!(c[k] > 0)) continue; let hi = 0; for (let i = k - 251; i <= k; i++) if (c[i] > hi) hi = c[i]; if (hi > 0 && c[k] >= hi) nh = true; }
    rows.push({ ...n, m: c[t - 21] / c[t - 252] - 1, nh }); }
  if (rows.length < SK.minPool) return [];
  const mp = rows.map((r) => r.m), car = new Set(carMomFired(x).map((r) => r.sym));
  return rows.map((r) => { const mom = pct(mp, r.m) >= SK.top, c = car.has(r.sym); return { sym: r.sym, value: r.value, mom, car: c, nh: r.nh, count: (mom ? 1 : 0) + (c ? 1 : 0) + (r.nh ? 1 : 0) }; })
    .filter((r) => r.count >= SK.minCount).sort((a, b) => b.count - a.count || (a.sym < b.sym ? -1 : 1));
}
export function stack(x: SKCtx, o: { started: boolean }): Orders | null {
  const sells: string[] = []; for (const [sym, p] of Object.entries(x.st.pos)) { const i = x.dates.indexOf(p.entryDate); if (i >= 0 && x.t - i + 1 >= SK.hold) sells.push(sym); }
  const review = isMonthStart(x.dates, x.t) || (!o.started && x.held.size === 0), buys: Buy[] = [];
  if (review) { const fired = stackFired(x).filter((r) => !x.held.has(r.sym)); for (const r of fired) buys.push({ sym: r.sym, value: r.value, stop: 1, w: SK.tranche / fired.length }); }
  return buys.length || sells.length ? { buys, sells } : null;
}
