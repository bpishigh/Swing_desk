import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carMom, carMomFired, CM } from '../src/engine/car-mom.ts';
// 120 names, 400 sessions. Momentum and the results-day jump both rise with the index; the top third on both are the last third of names. One name has no announcement date and one announced too long ago.
const N = 120, T = 400, dates = Array.from({ length: T + 1 }, (_, i) => `d${String(i).padStart(4, '0')}`);
const series = new Map(), el: Array<{ sym: string; value: number }> = [], fund: any = {};
for (let i = 0; i < N; i++) { const sym = `S${String(i).padStart(3, '0')}`, c = new Array(T + 1).fill(0); for (let k = 0; k <= T; k++) c[k] = 100 * (1 + (i / N) * (k / T) * 0.5) * (k >= 380 ? 1 + (i / N) * 0.1 : 1); series.set(sym, { c }); el.push({ sym, value: 1e9 }); fund[sym] = { asOf: `${dates[379]}T10:00:00+05:30` }; }
fund['S119'] = {}; fund['S118'] = { asOf: `${dates[100]}T10:00:00` };
const st: any = { pos: {}, started: false };
test('fires names in the top third on reaction and momentum, skips missing or stale announcements', () => { const f = carMomFired({ el, series: series as any, t: T, dates, held: new Set(), fund, st }); assert.ok(f.length > 5); assert.ok(f.every((r) => Number(r.sym.slice(1)) >= 70)); assert.ok(!f.some((r) => r.sym === 'S119' || r.sym === 'S118')); });
test('buys one tranche of 1/6 split equally, skips held names', () => { const o = carMom({ el, series: series as any, t: T, dates, held: new Set(['S110']), fund, st }, { started: false })!; const tot = o.buys.reduce((a, b) => a + (b.w ?? 0), 0); assert.ok(Math.abs(tot - CM.tranche) < 1e-9); assert.equal(o.buys.some((b) => b.sym === 'S110'), false); });
test('sells a name after 126 sessions', () => { const s2: any = { pos: { S100: { entryDate: dates[T - 126 + 1] } }, started: true }; const o = carMom({ el, series: series as any, t: T, dates, held: new Set(['S100']), fund, st: s2 }, { started: true })!; assert.ok(o.sells.includes('S100')); });
