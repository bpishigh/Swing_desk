// Consolidated stock score (information only). Definition = the registered SCORES rule (docs/replay/SCORES-PREREG.md, C-288): no weights, no tuning.
// Each part is the percentile rank (0 to 1, higher is better) among the names that have it tonight; a score is the plain mean of the parts a name has.
// Technical T (needs 240 valid closes in 252 sessions, at least 4 of 5 parts): trend, 12-1 momentum, 52-week-high proximity, industry momentum, low volatility.
// Fundamental F (at least 3 of 5 parts): quality, earnings yield, revenue growth, profit growth, low dilution. Consolidated C = mean of T and F, for names that have both.
// Pure: data in, rows out. Measured record (C-288, C-289): the scores rank stocks in the right order, but the long-only edge after costs is not significant. Shown as information, not as a signal.
import { pct, qualityRanked } from './batch-a.ts';
import type { Features } from './fundamentals-asof.ts';
import type { Name, Ser } from './first-wave.ts';

export const SS = { minValid: 240, minTech: 4, minFund: 3, minPeers: 5, minPool: 50 };
export interface ScoreCtx { el: Name[]; series: Map<string, Ser>; t: number; fund: Record<string, Features>; group: (sym: string) => string | null }
export interface ScoreRow { sym: string; industry: string | null; T: number | null; F: number | null; C: number | null; tech: Record<string, number | null>; fundp: Record<string, number | null>; raw: { mom: number | null; high: number | null; qyoyPbt: number | null; earningsYield: number | null } }
const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const r4 = (v: number | null) => (v == null ? null : Math.round(v * 10000) / 10000);

export function stockScores(x: ScoreCtx): ScoreRow[] {
  const { t } = x, T = new Map<string, Record<string, number | null>>();
  for (const n of x.el) {
    const c = x.series.get(n.sym)?.c; if (!c || t < 252 || !(c[t] > 0)) continue;
    let valid = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0) valid++; if (valid < SS.minValid) continue;
    let sma = 0, cnt = 0, hi = 0; for (let i = t - 199; i <= t; i++) if (c[i] > 0) { sma += c[i]; cnt++; } for (let i = t - 251; i <= t; i++) if (c[i] > hi) hi = c[i];
    let s1 = 0, s2 = 0, m = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0 && c[i - 1] > 0) { const r = c[i] / c[i - 1] - 1; s1 += r; s2 += r * r; m++; }
    const mu = s1 / m, vol = Math.sqrt(Math.max(1e-12, (s2 - m * mu * mu) / (m - 1)));
    T.set(n.sym, { trend: cnt >= 150 ? c[t] / (sma / cnt) - 1 : null, mom: c[t - 21] > 0 && c[t - 252] > 0 ? c[t - 21] / c[t - 252] - 1 : null, high: hi > 0 ? c[t] / hi : null, vol: -vol, r126: c[t - 126] > 0 ? c[t] / c[t - 126] - 1 : null, ind: null });
  }
  const byInd = new Map<string, Array<[string, number]>>();
  for (const [s, v] of T) { const g = x.group(s); if (g && ok(v.r126)) { const a = byInd.get(g) ?? []; a.push([s, v.r126]); byInd.set(g, a); } }
  for (const [s, v] of T) { const g = x.group(s), peers = g ? (byInd.get(g) ?? []).filter(([p]) => p !== s) : []; v.ind = peers.length >= SS.minPeers ? mean(peers.map((p) => p[1])) : null; }
  const q = new Map(qualityRanked({ el: x.el, fund: x.fund, group: x.group } as any).map((r) => [r.sym, r.s]));
  const F = new Map<string, Record<string, number | null>>();
  for (const n of x.el) { const f = x.fund[n.sym]; if (!f) continue;
    F.set(n.sym, { qual: q.get(n.sym) ?? null, val: ok(f.earningsYield) && f.earningsYield > 0 && ok(f.ttm?.pat) && f.ttm.pat > 0 ? f.earningsYield : null, rev: ok(f.growth?.revenue) ? f.growth.revenue : null, pbt: ok(f.growth?.pbtPre) ? f.growth.pbtPre : null,
      dil: ok(f.shares) && ok(f.sharesYearAgoRolled) && f.sharesYearAgoRolled > 0 && !f.sharesFlag ? -(f.shares / f.sharesYearAgoRolled - 1) : null }); }
  const parts = (M: Map<string, Record<string, number | null>>, keys: string[]) => { const pools = Object.fromEntries(keys.map((k) => [k, [...M.values()].map((v) => v[k]).filter(ok)])), out = new Map<string, Record<string, number | null>>();
    for (const [s, v] of M) out.set(s, Object.fromEntries(keys.map((k) => [k, ok(v[k]) && pools[k].length >= SS.minPool ? pct(pools[k], v[k] as number) : null]))); return out; };
  const tp = parts(T, ['trend', 'mom', 'high', 'ind', 'vol']), fp = parts(F, ['qual', 'val', 'rev', 'pbt', 'dil']);
  const score = (p: Record<string, number | null> | undefined, min: number) => { const v = p ? Object.values(p).filter(ok) : []; return v.length >= min ? mean(v) : null; };
  const rows: ScoreRow[] = [];
  for (const n of x.el) { const tpp = tp.get(n.sym), fpp = fp.get(n.sym); const Ts = score(tpp, SS.minTech), Fs = score(fpp, SS.minFund); if (Ts == null && Fs == null) continue;
    const f = x.fund[n.sym], tv = T.get(n.sym);
    rows.push({ sym: n.sym, industry: x.group(n.sym), T: r4(Ts), F: r4(Fs), C: Ts != null && Fs != null ? r4((Ts + Fs) / 2) : null,
      tech: Object.fromEntries(['trend', 'mom', 'high', 'ind', 'vol'].map((k) => [k, r4(tpp?.[k] ?? null)])), fundp: Object.fromEntries(['qual', 'val', 'rev', 'pbt', 'dil'].map((k) => [k, r4(fpp?.[k] ?? null)])),
      raw: { mom: r4(tv?.mom ?? null), high: r4(tv?.high ?? null), qyoyPbt: r4(f?.qyoy?.pbtPre ?? null), earningsYield: r4(f?.earningsYield ?? null) } }); }
  return rows;
}
