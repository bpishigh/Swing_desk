// GAPFILL analysis (docs/replay/GAPFILL-PREREG.md, committed before this run). One run.
import { loadIndia } from './lib/study-harness.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const out = [], log = (s) => { console.log(s); out.push(s); }, f2 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(2) + '%' : 'n/a');
const D = JSON.parse(readFileSync('data/india/intraday/gapfill-60d.json', 'utf8')), H = loadIndia(), { dates, series, N, syms } = H, idx = new Map(dates.map((d, i) => [d, i])), sidx = new Map(syms.map((s, k) => [s, k]));
const med = (a) => { const x = Float64Array.from(a).sort(); return x.length ? x[x.length >> 1] : NaN; };
const byDay = {}; let dropped = 0, used = 0;
for (const [sym, rows] of Object.entries(D.bars)) { const k = sidx.get(sym); if (k == null) continue; const c = series.get(sym).c, v = series.get(sym).v;
  for (const [d, o0, c0, o3, o10] of rows) { const t = idx.get(d); if (t == null || t < 30) continue; const b = H.uniq[t]?.rows?.[sym], pb = H.uniq[t - 1]?.rows?.[sym]; if (!b || b[0] !== 'EQ') continue; const prevC = b[1], op = b[2], hi = b[3], lo = b[4], cl = b[5];
    if (!(prevC >= 20 && op > 0 && cl > 0 && o0 > 0 && c0 > 0)) continue; let s = 0, n = 0; for (let i = t - 20; i < t; i++) if (c[i] > 0 && v[i] >= 0) { s += c[i] * v[i]; n++; } if (n < 14 || s / n < H.floor) continue;
    if (Math.abs(o0 / op - 1) > 0.005) { dropped++; continue; } used++; (byDay[d] ??= []).push({ sym, gap: op / prevC - 1, F: [op, c0, o3, o10], cl, hi, lo, c0 }); } }
const FN = ['F0 opening print', 'F1 09:20 (primary)', 'F2 09:30', 'F3 10:00'], days = Object.keys(byDay).sort(), acc = {};
for (const d of days) { const L = byDay[d]; if (L.length < 100) continue; const meds = [0, 1, 2, 3].map((f) => med(L.filter((x) => x.F[f] > 0).map((x) => x.cl / x.F[f] - 1)));
  for (const x of L) { const bk = x.gap <= -0.03 ? 'gap <= -3% (long)' : x.gap < -0.01 ? 'gap -3% to -1% (long)' : x.gap >= 0.03 ? 'gap >= +3% (short)' : x.gap >= 0.01 ? 'gap +1% to +3% (short)' : null; if (!bk) continue; const sg = x.gap < 0 ? 1 : -1, wk = new Date(Date.parse(d) - ((new Date(d).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    const r = (acc[bk] ??= { n: 0, ex: [0, 0, 0, 0], nn: [0, 0, 0, 0], wk: {}, ext: 0, fx: 0 }); r.n++;
    for (let f = 0; f < 4; f++) if (x.F[f] > 0) { const e = sg * (x.cl / x.F[f] - 1 - meds[f]); r.ex[f] += e; r.nn[f]++; if (f === 1) { (r.wk[wk] ??= { n: 0, s: 0 }); r.wk[wk].n++; r.wk[wk].s += e; } }
    if (x.F[1] > 0) { r.fx++; if (sg > 0 ? x.lo >= 0.999 * x.c0 : x.hi <= 1.001 * x.c0) r.ext++; } } }
log(`GAPFILL | sessions ${days[0]} to ${days[days.length - 1]} (${days.length}) | symbol-days used ${used}, dropped for open mismatch ${dropped}`);
const verdicts = {};
for (const bk of ['gap <= -3% (long)', 'gap -3% to -1% (long)', 'gap +1% to +3% (short)', 'gap >= +3% (short)']) { const r = acc[bk]; if (!r) { log(`\n${bk}: no events`); continue; } const m = (f) => r.ex[f] / r.nn[f], wks = Object.entries(r.wk).filter(([, w]) => w.n >= 10), pos = wks.filter(([, w]) => w.s / w.n - 0.004 > 0).length;
  const pass = r.n >= 150 && m(1) - 0.004 > 0 && wks.length && pos / wks.length >= 0.6; verdicts[bk] = pass;
  log(`\n${bk} | events ${r.n}`); log(`  mean excess gross: ${[0, 1, 2, 3].map((f) => `${FN[f]} ${f2(m(f))}`).join(' | ')}`); log(`  after 0.40% cost: ${[0, 1, 2, 3].map((f) => `${f2(m(f) - 0.004)}`).join(' | ')}`);
  log(`  F1 weeks positive after cost ${pos}/${wks.length} | share where the 09:20 price was already the day's ${bk.includes('long') ? 'low' : 'high'}: ${f2(r.ext / r.fx)} => ${pass ? 'PASS' : 'FAIL'}`); }
log('\nPASS buckets: ' + (Object.entries(verdicts).filter(([, v]) => v).map(([k]) => k).join('; ') || 'none'));
writeFileSync('docs/replay/GAPFILL-output.txt', out.join('\n') + '\n');
