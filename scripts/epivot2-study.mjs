// EPIVOT2 study (docs/replay/EPIVOT2-PREREG.md, registered and committed before the run): EPIVOT with the catalyst taken from filings as-of dates OR NSE board-meeting dates. India only. One run.
// Usage: node --max-old-space-size=7000 scripts/epivot2-study.mjs
import { loadIndia, loadUS } from './lib/study-harness.mjs';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const out = [], log = (s) => { console.log(s); out.push(s); };
const f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(2) + '%' : 'n/a');
function resultDates() { // symbol -> sorted unique as-of dates (IST date part)
  const m = new Map();
  for (const f of readdirSync('data/india/filings').filter((x) => x.endsWith('.json.gz'))) { try { const j = JSON.parse(gunzipSync(readFileSync('data/india/filings/' + f))); const s = new Set(); for (const r of j.results ?? []) if (r.asOf) s.add(String(r.asOf).slice(0, 10)); if (s.size) m.set(j.entity ?? f.replace('.json.gz', ''), [...s].sort()); } catch {} }
  const bm = JSON.parse(readFileSync('data/india/results-dates.json', 'utf8')).dates ?? {};
  for (const [sym, arr] of Object.entries(bm)) { const set = new Set(m.get(sym) ?? []); for (const d of arr) set.add(String(d).slice(0, 10)); m.set(sym, [...set].sort()); }
  return m;
}
function stats(T, label, split) {
  const f = (a) => { const n = a.length; if (!n) return null; const r = a.map((t) => t.ret), mean = r.reduce((x, y) => x + y, 0) / n, med = [...r].sort((x, y) => x - y)[n >> 1], w = r.filter((x) => x > 0), l = r.filter((x) => x <= 0);
    const pf = l.length ? w.reduce((x, y) => x + y, 0) / -l.reduce((x, y) => x + y, 0) : Infinity, top = [...r].sort((x, y) => y - x), ex2 = top.length > 2 ? top.slice(2).reduce((x, y) => x + y, 0) / (n - 2) : NaN, ex = a.filter((t) => Number.isFinite(t.bench)).map((t) => t.ret - t.bench + 0), exm = ex.length ? ex.reduce((x, y) => x + y, 0) / ex.length : NaN;
    return { n, mean, med, win: w.length / n, pf, ex2, exm, hold: a.reduce((x, t) => x + t.hold, 0) / n, open: a.filter((t) => t.open).length }; };
  const show = (s, nm) => s ? log(`  ${nm}: n ${s.n} mean net ${f1(s.mean)} median ${f1(s.med)} winners ${f1(s.win)} profit factor ${s.pf.toFixed(2)} mean ex best 2 ${f1(s.ex2)} mean excess vs index ${f1(s.exm)} avg hold ${s.hold.toFixed(0)} sessions open at data end ${s.open}`) : log(`  ${nm}: none`);
  log(`\n${label}`); const all = f(T), h1 = f(T.filter((t) => t.D < split)), h2 = f(T.filter((t) => t.D >= split)); show(all, 'whole'); show(h1, `signals before ${split}`); show(h2, `signals from ${split}`);
  const ys = [...new Set(T.map((t) => t.D.slice(0, 4)))].sort(); log('  by year: ' + ys.map((y) => { const s = f(T.filter((t) => t.D.startsWith(y))); return `${y} n ${s.n} mean ${f1(s.mean)}`; }).join(', '));
  return { all, h1, h2 };
}
function bar(label, r) { const { all, h1, h2 } = r; const ok = all && h1 && h2 && all.n >= 150 && h1.n >= 50 && h2.n >= 50 && h1.mean > 0 && h2.mean > 0 && all.pf >= 1.3 && h1.exm > 0 && h2.exm > 0 && all.ex2 > 0;
  log(`BAR ${label}: n>=150 & >=50/half ${all && all.n >= 150 && h1?.n >= 50 && h2?.n >= 50 ? 'yes' : 'no'}; mean net >0 both halves ${h1?.mean > 0 && h2?.mean > 0 ? 'yes' : 'no'}; PF>=1.3 ${all?.pf >= 1.3 ? 'yes' : 'no'}; excess vs index >0 both halves ${h1?.exm > 0 && h2?.exm > 0 ? 'yes' : 'no'}; mean ex best 2 >0 ${all?.ex2 > 0 ? 'yes' : 'no'} => ${ok ? 'PASS' : 'FAIL'}`); }
function run(H, name) {
  const us = H.market === 'us', { dates, series, N, syms } = H, S = syms.length, cost = us ? 0.004 : 0.013, rd = us ? null : resultDates();
  log(`\n===== ${name} | ${S} symbols, ${N} sessions ${dates[0]} to ${dates[N - 1]} | cost ${f1(cost)} =====`);
  const idxv = (D) => { const a = H.idxAt(D); return a >= 0 ? H.idx[H.ik[a]] : NaN; };
  const mktOk = new Uint8Array(N); for (let t = 25; t < N; t++) { const a = H.idxAt(dates[t]); if (a < 20) continue; let s10 = 0, s20 = 0; for (let i = 0; i < 20; i++) { const v = H.idx[H.ik[a - i]]; s20 += v; if (i < 10) s10 += v; } mktOk[t] = s10 / 10 > s20 / 20 ? 1 : 0; }
  const res = { A: [], B: [] }; const first = us ? 261 : 261;
  for (let k = 0; k < S; k++) { const sym = syms[k], s = series.get(sym), c = s.c, v = s.v, rdates = us ? null : rd.get(sym); if (!us && !rdates) continue;
    const busy = { A: -1, B: -1 };
    for (let t = first; t < N - 1; t++) { if (!(c[t] > 0 && c[t - 1] > 0)) continue; if (dates[t] < (us ? '2017-06-01' : '2019-10-01')) continue;
      const gap = us ? c[t] / c[t - 1] - 1 : H.open(sym, t) / c[t - 1] - 1; if (!(gap >= 0.10)) continue; if (!mktOk[t - 1]) continue;
      let vs = 0, vn = 0; for (let i = t - 50; i < t; i++) if (v[i] >= 0 && c[i] > 0) { vs += v[i]; vn++; } if (vn < 40 || !(v[t] >= 3 * (vs / vn))) continue;
      if (!(c[t - 61] > 0)) continue; const r60 = c[t - 1] / c[t - 61] - 1; if (r60 < -0.2 || r60 > 0.2) continue;
      let ts = 0, tn = 0; for (let i = t - 20; i < t; i++) if (c[i] > 0 && v[i] >= 0) { ts += c[i] * v[i]; tn++; } if (tn < 14 || ts / tn < H.floor) continue; if (!us) { const px = H.openRaw(sym, t - 1)?.[1]; if (!(px >= 20)) continue; } else if (!(c[t - 1] >= 5)) continue;
      let stop; if (us) stop = c[t - 1]; else { const row = H.uniq[t]?.rows?.[sym]; if (!row) continue; const hi = row[3], lo = row[4], cl = row[5]; if (!(hi > lo && cl > 0 && (cl - lo) / (hi - lo) >= 0.5)) continue; stop = (lo * c[t]) / cl;
        const ds = dates[t - 3]; if (!rdates.some((d) => d >= ds && d <= dates[t])) continue; }
      for (const [vr, n] of us ? [['A', 10]] : [['A', 10], ['B', 20]]) { if (t <= busy[vr]) continue; let ex = Math.min(N - 1, t + 60), op = true;
        for (let j = t + 1; j <= Math.min(N - 1, t + 60); j++) { if (!(c[j] > 0)) continue; let m = 0, mn = 0; for (let i = j - n + 1; i <= j; i++) if (c[i] > 0) { m += c[i]; mn++; } if (c[j] < stop || (mn >= n - 2 && c[j] < m / mn)) { ex = j; op = false; break; } }
        if (ex === t + 60) op = false; if (ex === N - 1 && t + 60 > N - 1) op = true; let xe = ex; while (xe > t && !(c[xe] > 0)) xe--; busy[vr] = xe;
        res[vr].push({ sym, D: dates[t], ret: c[xe] / c[t] - 1 - cost, bench: H.idxRet(dates[t], dates[xe]), hold: xe - t, open: op }); } } }
  const split = us ? '2022-01-01' : '2023-01-01';
  if (!us) { const a = stats(res.A, 'India variant A (exit below 10-session mean)', split); bar('A', a); const b = stats(res.B, 'India variant B (exit below 20-session mean)', split); bar('B', b); }
  else { stats(res.A, 'US information only (no catalyst filter)', split); log('US is information only: no pass or fail.'); }
}
const [which] = process.argv.slice(2);
run(loadIndia(), 'EPIVOT2 India');
writeFileSync('docs/replay/EPIVOT2-output.txt', out.join('\n') + '\n');
