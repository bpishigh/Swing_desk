// SHORT-1 study (docs/replay/SHORT-PREREG.md, registered before the run). One run. Usage: node --max-old-space-size=7000 scripts/short-study.mjs
import { loadUS } from './lib/study-harness.mjs';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const H = loadUS(), { dates, series, syms, N } = H;
const med = (a) => { const x = a.filter(Number.isFinite).sort((p, q) => p - q); return x.length ? x[x.length >> 1] : NaN; }, mean = (a) => { const x = a.filter(Number.isFinite); return x.length ? x.reduce((p, q) => p + q, 0) / x.length : NaN; };
const f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const files = {}; for (const f of readdirSync('data/us/short').filter((x) => /^\d{4}\.json\.gz$/.test(x))) Object.assign(files, JSON.parse(gunzipSync(readFileSync('data/us/short/' + f))).dates);
const sd = Object.keys(files).sort(); const addDays = (d, k) => new Date(Date.parse(d) + k * 864e5).toISOString().slice(0, 10);
const usable = (D) => { const u = sd.filter((s) => addDays(s, 14) <= D); return u.length >= 3 ? [u.at(-1), u.at(-3)] : null; };   // latest file and the one two settlement dates earlier
const me = []; for (let t = 1; t < N - 1; t++) if (dates[t].slice(0, 7) !== dates[t + 1].slice(0, 7) && dates[t].slice(0, 7) >= '2018-06' && dates[t].slice(0, 7) <= '2025-10' && t + 252 <= N - 1) me.push(t);
const GR = ['S1', 'S2', 'S3'], grp = Object.fromEntries(GR.map((k) => [k, []])), base = []; let nofile = 0, nofig = 0;
for (const t of me) {
  const D = dates[t], u = usable(D); if (!u) { nofile++; continue; } const [cur, prev] = u, rows = [];
  for (const sym of syms) {
    const c = series.get(sym).c; if (!(c[t] >= 5) || !(H.tv(sym, t - 19, t) >= 2e6)) continue;
    let c12 = NaN; for (let k = t + 252; k > t + 150; k--) if (c[k] > 0) { c12 = c[k] / c[t] - 1; break; } if (!Number.isFinite(c12)) continue;
    let top = NaN; if (t + 756 <= N - 1) { top = 0; for (let k = t + 1; k <= t + 756; k++) if (c[k] > top) top = c[k]; top = top / c[t]; }
    rows.push({ sym, t, c12, top, y: D.slice(0, 4), D });
  }
  if (rows.length < 100) continue;
  const m12 = med(rows.map((r) => r.c12)), q80 = rows.map((r) => r.c12).sort((a, b) => a - b)[Math.floor(rows.length * 0.8)];
  const have = rows.filter((r) => files[cur][r.sym] && Number.isFinite(files[cur][r.sym][2])); nofig += rows.length - have.length;
  const dtcs = have.map((r) => files[cur][r.sym][2]).sort((a, b) => a - b), p90 = dtcs[Math.floor(dtcs.length * 0.9)], p20 = dtcs[Math.floor(dtcs.length * 0.2)];
  for (const r of rows) { r.ex = r.c12 - m12; r.topq = r.c12 >= q80; r.x3 = Number.isFinite(r.top) ? r.top >= 3 : null; base.push(r); }
  for (const r of have) {
    const f = files[cur][r.sym], dtc = f[2]; if (dtc >= p90 && dtc > 0) grp.S1.push(r); if (dtc <= p20) grp.S3.push(r);
    const g = files[prev][r.sym]; if (g && g[0] > 0 && f[0] / g[0] - 1 >= 0.25 && dtc >= 3) grp.S2.push(r);
  }
}
const HALF = (r) => (r.D <= '2021-12-31' ? 'first' : 'second');
const cell = (E) => { const ex = E.map((r) => r.ex), s = [...ex].sort((a, b) => b - a), k = Math.floor(E.length * 0.05), x3 = E.filter((r) => r.x3 != null); return { n: E.length, med: med(ex), mean: mean(ex), exTop5: s.length > k ? mean(s.slice(k)) : NaN, topq: E.filter((r) => r.topq).length / (E.length || 1), x3: x3.length ? x3.filter((r) => r.x3).length / x3.length : NaN }; };
const bx3 = base.filter((r) => r.x3 != null), out = []; const log = (s) => { console.log(s); out.push(s); };
log(`SHORT-1 US | short files ${sd.length} (${sd[0]}..${sd.at(-1)}); month-ends ${me.length} (no file ${nofile}); liquid stock-months ${base.length}; without a figure ${nofig}; base 3x ${f1(bx3.filter((r) => r.x3).length / bx3.length)}; base top-quintile 20%`);
const res = {};
for (const k of GR) {
  res[k] = {}; log('\n' + k + ({ S1: ' crowded (top-tenth days to cover)', S2: ' rising shorts (+25% in a month, DTC>=3)', S3: ' uncrowded (bottom-fifth DTC, read only)' })[k]);
  for (const h of ['first', 'second']) { const c = cell(grp[k].filter((r) => HALF(r) === h)); res[k][h] = c; log(`  ${h}: n ${c.n} median excess ${f1(c.med)} mean ${f1(c.mean)} ex-top5% ${f1(c.exTop5)} top-quintile ${f1(c.topq)} 3x ${f1(c.x3)}`); }
  const ys = [...new Set(base.map((r) => r.y))].sort(); log('  by year (median excess, n>=20): ' + ys.map((y) => { const E = grp[k].filter((r) => r.y === y); return E.length >= 20 ? `${y} ${f1(med(E.map((r) => r.ex)))}` : null; }).filter(Boolean).join(', '));
}
log('\nBAR (n>=300 per half, median excess <= -3 pts, top-quintile <= 16%, both halves):');
for (const k of ['S1', 'S2']) log(`  ${k}: ${['first', 'second'].every((h) => res[k][h].n >= 300 && res[k][h].med <= -0.03 && res[k][h].topq <= 0.16) ? 'PASS' : 'FAIL'}`);
writeFileSync('docs/replay/SHORT-output.txt', out.join('\n') + '\n');
