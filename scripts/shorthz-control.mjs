// SHORTHZ control (written after the first run, disclosed): is the gap open-to-close effect an artifact of the opening print? One run.
// Same universe and benchmark as scripts/shorthz-study.mjs. Splits the two strongest gap buckets (gap <= -3% long, gap >= +3% short) by:
// (a) whether the open was within 0.1% of that day's extreme (low for long, high for short) in the raw bhav row; (b) liquidity tier; (c) market-wide gap days (median liquid gap beyond +-1%) versus others.
import { loadIndia } from './lib/study-harness.mjs';
import { writeFileSync } from 'node:fs';
const out = [], log = (s) => { console.log(s); out.push(s); }, f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(2) + '%' : 'n/a');
const H = loadIndia(), { dates, series, N, syms } = H, S = syms.length, c = syms.map((s) => series.get(s).c), v = syms.map((s) => series.get(s).v);
const med = (a) => { const x = Float64Array.from(a).sort(); return x.length ? x[x.length >> 1] : NaN; };
const opn = syms.map((s) => { const a = new Float64Array(N); for (let i = 0; i < N; i++) { const o = H.open(s, i); a[i] = o > 0 ? o : 0; } return a; });
const tvA = syms.map(() => new Float64Array(N)), liq = syms.map(() => new Uint8Array(N));
for (let k = 0; k < S; k++) { const ck = c[k], vk = v[k], val = new Float64Array(N); for (let i = 0; i < N; i++) val[i] = ck[i] > 0 && vk[i] >= 0 ? ck[i] * vk[i] : -1; let sum = 0, cnt = 0;
  for (let i = 0; i < N; i++) { if (val[i] >= 0) { sum += val[i]; cnt++; } if (i >= 20 && val[i - 20] >= 0) { sum -= val[i - 20]; cnt--; } if (i >= 252 && cnt >= 14 && ck[i] > 0 && sum / cnt >= 2e7) { const px = H.openRaw(syms[k], i)?.[1]; if (px >= 20) { liq[k][i] = 1; tvA[k][i] = sum / cnt; } } } }
const R = {}; const add = (key, y, x) => { const r = ((R[key] ??= {})[y <= '2018' ? 'a' : 'b'] ??= { n: 0, s: 0 }); r.n++; r.s += x; };
for (let t = 252; t <= N - 3; t++) {
  const rows = []; for (let k = 0; k < S; k++) { if (!liq[k][t]) continue; const c0 = c[k][t], o1 = opn[k][t + 1], c1 = c[k][t + 1]; if (!(c0 > 0 && o1 > 0 && c1 > 0)) continue; rows.push({ k, gap: o1 / c0 - 1, oc: c1 / o1 - 1 }); }
  if (rows.length < 30) continue; const mo = med(rows.map((r) => r.oc)), mg = med(rows.map((r) => r.gap)), mkt = Math.abs(mg) >= 0.01 ? 'market-wide gap day' : 'ordinary day', y = dates[t].slice(0, 4);
  for (const { k, gap, oc } of rows) { const long = gap <= -0.03, short = gap >= 0.03; if (!long && !short) continue; const side = long ? 'LONG gap<=-3%' : 'SHORT gap>=+3%', x = (long ? 1 : -1) * (oc - mo), row = H.uniq[t + 1].rows[syms[k]], o = row[2], hi = row[3], lo = row[4];
    const atExt = long ? lo >= o * 0.999 : hi <= o * 1.001; add(`${side} | open at day extreme: ${atExt ? 'yes' : 'no'}`, y, x); add(`${side} | tier ${tvA[k][t] >= 2e8 ? 'avg traded value >= Rs 20 crore' : 'Rs 2 to 20 crore'}`, y, x); add(`${side} | ${mkt}`, y, x); add(`${side} | all`, y, x); }
}
for (const key of Object.keys(R).sort()) { const a = R[key].a ?? { n: 0, s: 0 }, b = R[key].b ?? { n: 0, s: 0 }; log(`${key}: 2011-2018 n ${a.n} mean excess ${f1(a.s / a.n)} | 2019+ n ${b.n} mean excess ${f1(b.s / b.n)}`); }
writeFileSync('docs/replay/SHORTHZ-control-output.txt', out.join('\n') + '\n');
