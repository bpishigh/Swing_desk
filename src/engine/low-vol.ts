// LOWVOL paper book (C-285; rule from docs/replay/LOWVOL-PREREG.md, registered 6 Dec 2026, adopted as a labelled exception to its pass rule). Pure: data in, orders out.
// Quarterly review on the last session of March, June, September and December (and once at the start). Pool = the 150 most liquid names of the top-500 list. Hold the 30 lowest 252-session volatility names,
// weights proportional to 1 / volatility capped at 5% (excess spread over uncapped names). Long only, no stop (stop = 1 never triggers). Sells every held name that leaves the 30.
// Known differences from the registered study, disclosed in the rule row: fills at the next open (house rule C-139), not the next close; a name that stays is not trimmed or topped up to the new weight (only entries and exits trade).
import type { Ctx, Name, Orders } from './first-wave.ts';
import type { Buy } from './stock-book.ts';
export const LV = { pool: 150, names: 30, window: 252, minValid: 240, cap: 0.05 };
export function capWeights(vol: number[], cap: number): number[] {
  const n = vol.length, inv = vol.map((v) => 1 / v), tot = inv.reduce((a, b) => a + b, 0); let w = inv.map((x) => x / tot); const fixed = new Array<boolean>(n).fill(false);
  for (let it = 0; it < 50; it++) { let over = false; for (let i = 0; i < n; i++) if (!fixed[i] && w[i] > cap + 1e-12) { w[i] = cap; fixed[i] = true; over = true; }
    if (!over) break; let fs = 0, free = 0; for (let i = 0; i < n; i++) { if (fixed[i]) fs += w[i]; else free += inv[i]; }
    for (let i = 0; i < n; i++) if (!fixed[i]) w[i] = ((1 - fs) * inv[i]) / free; }
  return w;
}
export function lowVolRanked(x: Ctx): Array<Name & { vol: number; w: number }> {
  const pool = [...x.el].sort((a, b) => b.value - a.value || (a.sym < b.sym ? -1 : 1)).slice(0, LV.pool), rows: Array<Name & { vol: number }> = [];
  for (const n of pool) { const c = x.series.get(n.sym)?.c; if (!c || x.t < LV.window) continue; let m = 0, s = 0, s2 = 0;
    for (let i = x.t - LV.window + 1; i <= x.t; i++) if (c[i] > 0 && c[i - 1] > 0) { const r = c[i] / c[i - 1] - 1; s += r; s2 += r * r; m++; }
    if (m < LV.minValid) continue; const mu = s / m; rows.push({ ...n, vol: Math.sqrt(Math.max(1e-12, (s2 - m * mu * mu) / (m - 1))) }); }
  rows.sort((a, b) => a.vol - b.vol || (a.sym < b.sym ? -1 : 1)); const low = rows.slice(0, LV.names), w = capWeights(low.map((r) => r.vol), LV.cap);
  return low.map((r, i) => ({ ...r, w: w[i] }));
}
export function lowVol(x: Ctx, o: { quarterEnd: boolean; started: boolean }): Orders | null {
  if (!(o.quarterEnd || (!o.started && x.held.size === 0))) return null;
  const pick = lowVolRanked(x); if (pick.length < 20) return null;   // fewer than 20 scorable names: do nothing and say so (the caller logs a null)
  const keep = new Set(pick.map((r) => r.sym)), buys: Buy[] = pick.filter((r) => !x.held.has(r.sym)).map((r) => ({ sym: r.sym, value: r.value, stop: 1, w: r.w }));
  const sells = [...x.held].filter((s) => !keep.has(s)); return buys.length || sells.length ? { buys, sells } : null;
}
