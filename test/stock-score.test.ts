import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stockScores } from '../src/engine/stock-score.ts';
// 80 names, 300 sessions. Name i drifts up faster for higher i, so momentum, trend and high-proximity rank rises with i. Fundamentals: growth and earnings yield rise with i for the first 60 names; the last 20 have no figures.
const N = 80, T = 300, series = new Map(), el: any[] = [], fund: any = {};
for (let i = 0; i < N; i++) { const sym = `S${String(i).padStart(3, '0')}`, c = new Array(T + 1).fill(0); for (let k = 0; k <= T; k++) c[k] = 100 * Math.pow(1 + (i + 1) * 0.0004, k) * (1 + 0.002 * ((k * 7 + i) % 5)); series.set(sym, { c }); el.push({ sym, value: 1e9 });
  if (i < 60) fund[sym] = { financial: false, quarterlyEbitMargin: [], earningsYield: 0.02 + i * 0.001, ttm: { pat: 1 }, growth: { revenue: i / 100, pbtPre: i / 50 }, shares: 100, sharesYearAgoRolled: 100, sharesFlag: false, qyoy: { pbtPre: i / 50 } }; }
const rows = stockScores({ el, series: series as any, t: T, fund, group: (s) => (Number(s.slice(1)) % 8 === 0 ? 'A' : Number(s.slice(1)) % 2 ? 'B' : 'C') });
const by = new Map(rows.map((r) => [r.sym, r]));
test('every name has a technical score, only names with figures have a fundamental and a combined score', () => { assert.equal(rows.length, N); assert.ok(by.get('S010')!.F != null && by.get('S010')!.C != null); assert.equal(by.get('S070')!.F, null); assert.equal(by.get('S070')!.C, null); assert.ok(by.get('S070')!.T != null); });
test('scores run from 0 to 1 and the faster-growing name ranks higher on both', () => { for (const r of rows) for (const v of [r.T, r.F, r.C]) if (v != null) assert.ok(v >= 0 && v <= 1); assert.ok(by.get('S055')!.F! > by.get('S005')!.F!); assert.ok(by.get('S075')!.T! > by.get('S005')!.T!); });
test('a name with fewer than 240 valid closes is not scored', () => { const s2 = new Map(series as any); const c = [...(series.get('S001') as any).c]; for (let k = 0; k < 100; k++) c[T - k] = 0; c[T] = 100; s2.set('S001', { c }); const r = stockScores({ el, series: s2 as any, t: T, fund, group: () => null }); assert.equal(r.find((x) => x.sym === 'S001')?.T ?? null, null); });
