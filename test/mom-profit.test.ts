import { test } from 'node:test';
import assert from 'node:assert/strict';
import { momProfit, momProfitFired, MP } from '../src/engine/mom-profit.ts';
// 150 names; momentum and quarterly profit growth rise with index; the top third on both are the last 50 names. The book buys one tranche split equally and sells nothing yet.
const N = 150, T = 300, dates = Array.from({ length: T + 1 }, (_, i) => `2026-${i < 300 ? '11' : '12'}-${String(1 + (i % 28)).padStart(2, '0')}`);
dates[T - 1] = '2026-11-30'; dates[T] = '2026-12-01';
const mk = (i: number) => { const c = new Array(T + 1).fill(100); for (let k = 0; k <= T; k++) c[k] = 100 * (1 + (i / N) * (k / T)); return c; };
const series = new Map(), el: Array<{ sym: string; value: number }> = [], fund: any = {};
for (let i = 0; i < N; i++) { const sym = `S${String(i).padStart(3, '0')}`; series.set(sym, { c: mk(i) }); el.push({ sym, value: 1e9 }); fund[sym] = { qyoy: { revenue: 0.1, pbtPre: i / N } }; }
fund['S149'] = { qyoy: { revenue: null, pbtPre: null } };   // no figure: not ranked
const st: any = { pos: {}, started: false };
test('fires names in the top third on momentum and profit growth', () => { const f = momProfitFired({ el, series: series as any, t: T, dates, held: new Set(), fund, st }); assert.ok(f.length > 30); assert.ok(f.every((r) => Number(r.sym.slice(1)) >= 90)); });
test('buys one tranche of 1/12 of the book split equally and skips held names', () => { const o = momProfit({ el, series: series as any, t: T, dates, held: new Set(['S100']), fund, st }, { started: false })!; const tot = o.buys.reduce((a, b) => a + (b.w ?? 0), 0); assert.ok(Math.abs(tot - MP.tranche) < 1e-9); assert.equal(o.buys.some((b) => b.sym === 'S100'), false); });
test('sells a name after 252 sessions', () => { const s2: any = { pos: { S120: { entryDate: dates[T - 252] } }, started: true }; const o = momProfit({ el, series: series as any, t: T, dates, held: new Set(['S120']), fund, st: s2 }, { started: true })!; assert.ok(o.sells.includes('S120')); });
