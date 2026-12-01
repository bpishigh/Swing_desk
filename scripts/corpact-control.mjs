// CORPACT control (addendum written after the first run, disclosed in the PREREG): the same events and windows, but excess is against the median liquid stock over the same dates (the desk's usual comparator), not the Nifty 500.
// Run once, after the registered run; the registered bar and its verdict (index excess) are not changed by this.
import { loadIndia } from './lib/study-harness.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const H = loadIndia(), { dates, series, syms, N } = H;
const rows = [...JSON.parse(readFileSync('data/india/corp-actions-history-pre2019.json', 'utf8')), ...JSON.parse(readFileSync('data/india/corp-actions-history.json', 'utf8'))];
const typ = (s) => { s = (s || '').toLowerCase(); if (/buy ?back/.test(s)) return 'buyback'; if (/demerger|de-merger|spin|arrangement|scheme of/.test(s)) return 'demerger'; if (/bonus/.test(s)) return 'bonus'; if (/split|sub-?division|face value/.test(s)) return 'split'; if (/rights/.test(s)) return 'rights'; return null; };
const seen = new Set(), ev = []; for (const r of rows) { const t = typ(r.subject); if (!t || !r.exDate) continue; const k = r.symbol + t + r.exDate; if (seen.has(k)) continue; seen.add(k); ev.push({ sym: r.symbol, type: t, ex: r.exDate }); }
const CELLS = [['buyback', 'RUNIN'], ['buyback', 'P60'], ['rights', 'RUNIN'], ['rights', 'P60'], ['bonus', 'P60'], ['bonus', 'P250'], ['split', 'P60'], ['split', 'P250'], ['demerger', 'P60'], ['demerger', 'P250']];
const med = (a) => { const x = [...a].sort((p, q) => p - q); return x.length ? x[x.length >> 1] : NaN; }, f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const idxOf = (d) => { let lo = 0, hi = N - 1, a = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (dates[m] >= d) { a = m; hi = m - 1; } else lo = m + 1; } return a; };
const cache = new Map(); const baseline = (a, b, x) => { const key = a + '_' + b; if (cache.has(key)) return cache.get(key); const r = []; for (const sym of syms) { const c = series.get(sym).c; if (!(c[a] > 0) || !(c[b] > 0)) continue; const raw = H.openRaw(sym, x - 1)?.[1]; if (!(raw >= 20) || !(H.tv(sym, x - 21, x - 1) >= 2e7)) continue; r.push(c[b] / c[a] - 1); } const v = { med: med(r), n: r.length, idx: H.idxRet(dates[a], dates[b]) }; cache.set(key, v); return v; };
const res = {}, out = [], log = (s) => { console.log(s); out.push(s); };
for (const e of ev) {
  const s = series.get(e.sym); if (!s || e.ex < '2011-01-01') continue; const x = idxOf(e.ex); if (x < 30) continue; const raw = H.openRaw(e.sym, x - 1)?.[1]; if (!(raw >= 20) || !(H.tv(e.sym, x - 21, x - 1) >= 2e7)) continue;
  for (const [ty, w] of CELLS) { if (ty !== e.type) continue; const a = w === 'RUNIN' ? x - 11 : x, b = w === 'RUNIN' ? x - 1 : x + (w === 'P60' ? 60 : 250); if (b >= N - 1 || !(s.c[a] > 0) || !(s.c[b] > 0)) continue;
    const bl = baseline(a, b, x), r = s.c[b] / s.c[a] - 1; (res[ty + ' ' + w] ??= []).push({ ex: e.ex, y: e.ex.slice(0, 4), vsIdx: r - bl.idx, vsMed: r - bl.med, blVsIdx: bl.med - bl.idx }); }
}
log('CORPACT control: excess against the median liquid stock over the same dates (same events and windows as the registered run)');
for (const [ty, w] of CELLS) { const k = ty + ' ' + w, E = res[k] ?? []; log('\n' + k);
  for (const [h, A] of [['first', E.filter((r) => r.ex <= '2018-12-31')], ['second', E.filter((r) => r.ex > '2018-12-31')]]) { const pos = A.filter((r) => r.vsMed > 0).length / (A.length || 1); log(`  ${h}: n ${A.length} median excess vs index ${f1(med(A.map((r) => r.vsIdx)))} | median stock vs index over the same windows ${f1(med(A.map((r) => r.blVsIdx)))} | median excess vs median stock ${f1(med(A.map((r) => r.vsMed)))} positive ${f1(pos)}`); } }
writeFileSync('docs/replay/CORPACT-control-output.txt', out.join('\n') + '\n');
