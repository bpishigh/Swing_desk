// CORPACT study (docs/replay/CORPACT-PREREG.md, registered before the run). One run. Usage: node --max-old-space-size=7000 scripts/corpact-study.mjs
import { loadIndia } from './lib/study-harness.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const H = loadIndia(), { dates, series, N } = H;
const rows = [...JSON.parse(readFileSync('data/india/corp-actions-history-pre2019.json', 'utf8')), ...JSON.parse(readFileSync('data/india/corp-actions-history.json', 'utf8'))];
const typ = (s) => { s = (s || '').toLowerCase(); if (/buy ?back/.test(s)) return 'buyback'; if (/demerger|de-merger|spin|arrangement|scheme of/.test(s)) return 'demerger'; if (/bonus/.test(s)) return 'bonus'; if (/split|sub-?division|face value/.test(s)) return 'split'; if (/rights/.test(s)) return 'rights'; return null; };
const seen = new Set(), ev = []; for (const r of rows) { const t = typ(r.subject); if (!t || !r.exDate) continue; const k = r.symbol + t + r.exDate; if (seen.has(k)) continue; seen.add(k); ev.push({ sym: r.symbol, type: t, ex: r.exDate }); }
const CELLS = [['buyback', 'RUNIN'], ['buyback', 'P60'], ['rights', 'RUNIN'], ['rights', 'P60'], ['bonus', 'P60'], ['bonus', 'P250'], ['split', 'P60'], ['split', 'P250'], ['demerger', 'P60'], ['demerger', 'P250']];
const med = (a) => { const x = [...a].sort((p, q) => p - q); return x.length ? x[x.length >> 1] : NaN; }, mean = (a) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : NaN), f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const out = [], log = (s) => { console.log(s); out.push(s); };
const idxOf = (d) => { let lo = 0, hi = N - 1, a = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (dates[m] >= d) { a = m; hi = m - 1; } else lo = m + 1; } return a; };
const res = {}; let dropped = {}, illiquid = 0;
for (const e of ev) {
  const s = series.get(e.sym); if (!s || e.ex < '2011-01-01') continue; const x = idxOf(e.ex); if (x < 30) continue;
  const raw = H.openRaw(e.sym, x - 1)?.[1]; if (!(raw >= 20) || !(H.tv(e.sym, x - 21, x - 1) >= 2e7)) { illiquid++; continue; }
  for (const [ty, w] of CELLS) { if (ty !== e.type) continue;
    const a = w === 'RUNIN' ? x - 11 : x, b = w === 'RUNIN' ? x - 1 : x + (w === 'P60' ? 60 : 250); if (b >= N - 1) { (dropped[ty + w] ??= 0); dropped[ty + w]++; continue; }
    const c0 = s.c[a], c1 = s.c[b]; if (!(c0 > 0) || !(c1 > 0)) { (dropped[ty + w] ??= 0); dropped[ty + w]++; continue; }
    const bm = H.idxRet(dates[a], dates[b]); if (!Number.isFinite(bm)) continue; const k = ty + ' ' + w; (res[k] ??= []).push({ ex: e.ex, y: e.ex.slice(0, 4), r: c1 / c0 - 1, ex_: c1 / c0 - 1 - bm }); }
}
log(`CORPACT India | events ${ev.length}; illiquid skipped ${illiquid}; dropped (no price or incomplete window) ${JSON.stringify(dropped)}`);
const pass = {};
for (const [ty, w] of CELLS) {
  const k = ty + ' ' + w, E = res[k] ?? [], hs = { first: E.filter((r) => r.ex <= '2018-12-31'), second: E.filter((r) => r.ex > '2018-12-31') }; log('\n' + k); let ok = true; const thr = w === 'P250' ? 0.05 : 0.02;
  for (const [h, A] of Object.entries(hs)) { const ex = A.map((r) => r.ex_), m = med(ex), pos = ex.filter((v) => v > 0).length / (ex.length || 1); log(`  ${h}: n ${A.length} median excess ${f1(m)} mean ${f1(mean(ex))} positive ${f1(pos)}`); if (!(A.length >= 60 && m >= thr && pos >= 0.55)) ok = false; }
  const ys = [...new Set(E.map((r) => r.y))].sort(), yl = ys.map((y) => [y, E.filter((r) => r.y === y)]).filter(([, A]) => A.length >= 8).map(([y, A]) => [y, med(A.map((r) => r.ex_)), A.length]); const posY = yl.filter(([, m]) => m > 0).length;
  log('  by year (median excess, n>=8): ' + yl.map(([y, m, n]) => `${y} ${f1(m)} (${n})`).join(', ')); if (!(yl.length && posY / yl.length >= 0.6)) ok = false; pass[k] = ok; log(`  => ${ok ? 'PASS' : 'FAIL'}`);
}
log('\nPASS cells: ' + (Object.entries(pass).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none'));
writeFileSync('docs/replay/CORPACT-output.txt', out.join('\n') + '\n');
