import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stack, stackFired, SK } from '../src/engine/stack-signals.ts';
// 150 names, 420 sessions. Name i rises faster for larger i; the last 30 names make a fresh high in the final week, the first 10 are flat. No results dates, so CAR never fires: only MOM with NH can reach two.
const N = 150, T = 420, dates = Array.from({ length: T + 1 }, (_, i) => `d${String(i).padStart(4, '0')}`);
const series = new Map(), el: Array<{ sym: string; value: number }> = [];
for (let i = 0; i < N; i++) { const sym = `S${String(i).padStart(3, '0')}`, c = new Array(T + 1).fill(0); for (let k = 0; k <= T; k++) c[k] = 100 * Math.pow(1 + (i < 10 ? 0 : i / 150) * 0.002, k) * (i >= 120 && k < T - 5 ? 0.8 : 1); series.set(sym, { c }); el.push({ sym, value: 1e9 }); }
const st: any = { pos: {}, started: false };
test('only names with momentum in the top third and a fresh high fire when no results signal exists', () => { const f = stackFired({ el, series: series as any, t: T, dates, held: new Set(), fund: {}, st }); assert.ok(f.length > 5); assert.ok(f.every((r) => r.mom && r.nh && !r.car && r.count === 2)); assert.ok(f.every((r) => Number(r.sym.slice(1)) >= 100)); });
test('a flat name never fires', () => { const f = stackFired({ el, series: series as any, t: T, dates, held: new Set(), fund: {}, st }); assert.ok(!f.some((r) => Number(r.sym.slice(1)) < 10)); });
test('buys one tranche of 1/6 split equally, skips held names', () => { const o = stack({ el, series: series as any, t: T, dates, held: new Set(['S140']), fund: {}, st }, { started: false })!; const tot = o.buys.reduce((a, b) => a + (b.w ?? 0), 0); assert.ok(Math.abs(tot - SK.tranche) < 1e-9); assert.equal(o.buys.some((b) => b.sym === 'S140'), false); });
test('sells a name after 126 sessions', () => { const s2: any = { pos: { S110: { entryDate: dates[T - 126 + 1] } }, started: true }; const o = stack({ el, series: series as any, t: T, dates, held: new Set(['S110']), fund: {}, st: s2 }, { started: true })!; assert.ok(o.sells.includes('S110')); });
