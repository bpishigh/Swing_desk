// SHORTHZ study (docs/replay/SHORTHZ-PREREG.md, registered and committed before the run). One run.
// Usage: node --max-old-space-size=7000 scripts/shorthz-study.mjs
import { loadIndia, loadUS } from './lib/study-harness.mjs';
import { writeFileSync } from 'node:fs';
const out = [], log = (s) => { console.log(s); out.push(s); };
const f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(2) + '%' : 'n/a');
const sorted = (a) => Float64Array.from(a).sort();
const med = (a) => { if (!a.length) return NaN; const x = sorted(a); return x[x.length >> 1]; };
const pct = (a, q) => { if (!a.length) return NaN; const x = sorted(a); return x[Math.min(x.length - 1, Math.floor(q * x.length))]; };
const add = (A, key, y, x) => { const o = (A[key] ??= {}); const r = (o[y] ??= { n: 0, s: 0 }); r.n++; r.s += x; };
const verdicts = {};
// one cell: halves by calendar year (<= 2018 / >= 2019), cost applied per trade; signed cells take the sign of the overall mean
function report(A, key, cost, signed, label, extraCost) {
  const Y = A[key] ?? {}, yrs = Object.keys(Y).sort(), half = (h) => { let n = 0, s = 0; for (const y of yrs) if ((h === 1) === (y <= '2018')) { n += Y[y].n; s += Y[y].s; } return { n, m: n ? s / n : NaN }; };
  const h1 = half(1), h2 = half(2), tn = h1.n + h2.n, tm = tn ? (h1.n * (h1.m || 0) + h2.n * (h2.m || 0)) / tn : NaN, sg = signed ? (tm >= 0 ? 1 : -1) : 1;
  const net = (m) => sg * m - cost, ok1 = h1.n >= 300 && net(h1.m) > 0, ok2 = h2.n >= 300 && net(h2.m) > 0;
  const yl = yrs.filter((y) => Y[y].n >= 30).map((y) => [y, Y[y].n, Y[y].s / Y[y].n]), posY = yl.filter(([, , m]) => net(m) > 0).length, shareY = yl.length ? posY / yl.length : 0;
  const pass = ok1 && ok2 && shareY >= 0.6; verdicts[label] = pass;
  log(`\n${label}${signed ? ` (side ${sg > 0 ? 'long' : 'short'})` : ''} | cost ${f1(cost)}`);
  log(`  2011-2018: n ${h1.n} gross excess ${f1(sg * h1.m)} after cost ${f1(net(h1.m))} | 2019+: n ${h2.n} gross excess ${f1(sg * h2.m)} after cost ${f1(net(h2.m))} | break-even cost ${f1(Math.abs(h1.m))} / ${f1(Math.abs(h2.m))}`);
  if (extraCost != null) log(`  info at ${f1(extraCost)} cost: ${f1(sg * h1.m - extraCost)} / ${f1(sg * h2.m - extraCost)}`);
  log(`  by year (n>=30, gross excess): ${yl.map(([y, n, m]) => `${y} ${f1(sg * m)} (${n})`).join(', ')}`);
  log(`  years positive after cost ${posY}/${yl.length} => ${pass ? 'PASS' : 'FAIL'}`);
}
function run(H, name) {
  const us = H.market === 'us', { dates, series, N, syms } = H, S = syms.length;
  log(`\n===== ${name} | ${S} symbols, ${N} sessions ${dates[0]} to ${dates[N - 1]} =====`);
  const c = syms.map((s) => series.get(s).c), v = syms.map((s) => series.get(s).v);
  const opn = us ? c : syms.map((s) => { const a = new Float64Array(N); for (let i = 0; i < N; i++) { const o = H.open(s, i); a[i] = o > 0 ? o : 0; } return a; });
  // liquidity flags
  const liq = syms.map(() => new Uint8Array(N));
  for (let k = 0; k < S; k++) { const ck = c[k], vk = v[k], val = new Float64Array(N); for (let i = 0; i < N; i++) val[i] = ck[i] > 0 && vk[i] >= 0 ? ck[i] * vk[i] : -1;
    let sum = 0, cnt = 0; for (let i = 0; i < N; i++) { if (val[i] >= 0) { sum += val[i]; cnt++; } if (i >= 20 && val[i - 20] >= 0) { sum -= val[i - 20]; cnt--; }
      if (i >= 252 && cnt >= 14 && ck[i] > 0 && sum / cnt >= H.floor) { const px = us ? ck[i] : H.openRaw(syms[k], i)?.[1]; if (px >= (us ? 5 : 20)) liq[k][i] = 1; } } }
  const A = {}, thr80 = new Float64Array(N).fill(Infinity), thr70 = new Float64Array(N).fill(Infinity), medH = new Float64Array(N).fill(NaN), lists = new Array(N);
  for (let t = 252; t <= N - 3; t++) {
    const list = []; for (let k = 0; k < S; k++) if (liq[k][t]) list.push(k); lists[t] = list; if (list.length < 30) continue;
    const r126 = []; for (const k of list) if (c[k][t - 126] > 0) r126.push(c[k][t] / c[k][t - 126] - 1); thr80[t] = pct(r126, 0.8); thr70[t] = pct(r126, 0.7);
    if (t <= N - 12) { const hr = []; for (const k of list) { const a = opn[k][t + 1], b = opn[k][t + 11]; if (a > 0 && b > 0) hr.push(b / a - 1); } if (hr.length >= 30) medH[t] = med(hr); }
    if (us) continue; const y = dates[t].slice(0, 4), g = [], ocN = [], ocT = [], rows = [];
    for (const k of list) { const c0 = c[k][t], o0 = opn[k][t], o1 = opn[k][t + 1], c1 = c[k][t + 1]; if (!(c0 > 0 && o0 > 0 && o1 > 0 && c1 > 0)) continue; const gap = o1 / c0 - 1, oc = c1 / o1 - 1, ot = c0 / o0 - 1; g.push(gap); ocN.push(oc); ocT.push(ot); rows.push([gap, oc, ot]); }
    if (rows.length < 30) continue; const mg = med(g), mo = med(ocN), d10 = pct(ocT, 0.1);
    for (const [gap, oc, ot] of rows) { if (ot <= d10) add(A, 'G1', y, gap - mg); const b = gap <= -0.03 ? 'G2a' : gap < -0.01 ? 'G2b' : gap >= 0.03 ? 'G2d' : gap >= 0.01 ? 'G2c' : null; if (b) add(A, b, y, oc - mo); }
  }
  // pullback signals
  const P1 = new Float64Array(N + 1), P2 = new Float64Array(N + 1), PC = new Int32Array(N + 1), rsi = new Float64Array(N);
  for (let k = 0; k < S; k++) { const ck = c[k];
    for (let i = 0; i < N; i++) { const ok = ck[i] > 0; P1[i + 1] = P1[i] + (ok ? ck[i] : 0); P2[i + 1] = P2[i] + (ok ? ck[i] * ck[i] : 0); PC[i + 1] = PC[i] + (ok ? 1 : 0); }
    let prev = 0, ag = 0, al = 0, n = 0; rsi.fill(NaN);
    for (let i = 0; i < N; i++) { if (!(ck[i] > 0)) continue; if (prev > 0) { const d = ck[i] - prev, gn = d > 0 ? d : 0, ls = d < 0 ? -d : 0; if (n < 14) { ag += gn / 14; al += ls / 14; n++; if (n === 14) rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); } else { ag = (ag * 13 + gn) / 14; al = (al * 13 + ls) / 14; rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); } } prev = ck[i]; }
    const last = { P1: -99, P2: -99, P3: -99 }; const lq = liq[k];
    for (let t = 252; t <= N - 12; t++) { if (!lq[t] || !Number.isFinite(medH[t])) continue;
      const cnt = PC[t + 1] - PC[t - 199]; if (cnt < 180) continue; const sma = (P1[t + 1] - P1[t - 199]) / cnt, cnt0 = PC[t - 19] - PC[t - 219]; if (cnt0 < 180) continue; const sma0 = (P1[t - 19] - P1[t - 219]) / cnt0, up = ck[t] > sma;
      let sig = []; if (up && sma > sma0 && rsi[t] < 30) sig.push('P1');
      const r126 = ck[t - 126] > 0 ? ck[t] / ck[t - 126] - 1 : NaN, strong = up && r126 >= thr80[t];
      if (strong && ck[t] < ck[t - 1] && ck[t - 1] < ck[t - 2] && ck[t - 2] < ck[t - 3] && ck[t - 3] > 0) sig.push('P2');
      if (strong) { const c20 = PC[t + 1] - PC[t - 19]; if (c20 >= 18) { const m20 = (P1[t + 1] - P1[t - 19]) / c20, sd = Math.sqrt(Math.max(0, (P2[t + 1] - P2[t - 19]) / c20 - m20 * m20)); if (ck[t] < m20 - 2 * sd) sig.push('P3'); } }
      for (const s of sig) { if (t < last[s] + 11) continue; const a = opn[k][t + 1], b = opn[k][t + 11]; if (!(a > 0 && b > 0)) continue; last[s] = t; add(A, s + (us ? '_US' : '_IN'), dates[t].slice(0, 4), b / a - 1 - medH[t]); }
    } }
  // report
  if (!us) { report(A, 'G1', 0.013, false, 'G1 OVERNIGHT (India)'); for (const [k, n] of [['G2a', 'gap <= -3%'], ['G2b', 'gap -3% to -1%'], ['G2c', 'gap +1% to +3%'], ['G2d', 'gap >= +3%']]) report(A, k, 0.004, true, `${k} GAP ${n} (India, open to close)`); }
  for (const s of ['P1', 'P2', 'P3']) report(A, s + (us ? '_US' : '_IN'), us ? 0.004 : 0.013, false, `${s} ${us ? 'US' : 'India'}`, us ? null : 0.006);
  if (!us) d1(H, c, opn, lists, thr70, syms);
}
function d1(H, c, opn, lists, thr70, syms) {
  const { dates, N } = H, months = [];
  for (let t = 252; t + 62 < N; t++) { if (dates[t] < '2020-02-01' || dates[t + 1].slice(0, 7) === dates[t].slice(0, 7)) continue; const list = lists[t]; if (!list || list.length < 30) continue;
    const all = [], hi = [], lo = [];
    for (const k of list) { const a = opn[k][t + 1], b = opn[k][t + 61]; if (!(a > 0 && b > 0)) continue; const r = b / a - 1; all.push(r);
      const ck = c[k]; let s = 0, n = 0, s0 = 0, n0 = 0, hh = 0; for (let i = t - 199; i <= t; i++) if (ck[i] > 0) { s += ck[i]; n++; } for (let i = t - 219; i <= t - 20; i++) if (ck[i] > 0) { s0 += ck[i]; n0++; } for (let i = t - 251; i <= t; i++) if (ck[i] > hh) hh = ck[i];
      if (n < 180 || n0 < 180 || !(ck[t] > s / n) || !(s / n > s0 / n0) || ck[t] < 0.9 * hh || !(ck[t - 126] > 0) || ck[t] / ck[t - 126] - 1 < thr70[t]) continue;
      let ds = 0, dn = 0; for (let j = 0; j < 5; j++) { const d = H.uniq[t - j]?.rows?.[syms[k]]?.[7]; if (typeof d === 'number' && d >= 0) { ds += d; dn++; } } if (dn < 4) continue; (ds / dn >= 40 ? hi : lo).push(r); }
    if (all.length < 30 || hi.length < 3 || lo.length < 3) continue; const m = med(all); months.push({ y: dates[t].slice(0, 4), hi: hi.reduce((p, q) => p + q, 0) / hi.length - m, lo: lo.reduce((p, q) => p + q, 0) / lo.length - m, nh: hi.length, nl: lo.length }); }
  log(`\nD1 DELIVERY QUALITY (India, 2020 on) | ${months.length} month-ends`);
  const ys = [...new Set(months.map((m) => m.y))].sort(), rows = ys.map((y) => { const a = months.filter((m) => m.y === y); const mh = a.reduce((p, q) => p + q.hi, 0) / a.length, ml = a.reduce((p, q) => p + q.lo, 0) / a.length; return [y, a.length, mh, ml]; });
  for (const [y, n, mh, ml] of rows) log(`  ${y}: months ${n} high-delivery excess ${f1(mh)} low-delivery excess ${f1(ml)} difference ${f1(mh - ml)}`);
  const mh = months.reduce((p, q) => p + q.hi, 0) / months.length, ml = months.reduce((p, q) => p + q.lo, 0) / months.length, yy = rows.filter(([, n]) => n >= 3), posY = yy.filter(([, , a, b]) => a - b > 0).length;
  const pass = mh - ml >= 0.02 && yy.length && posY / yy.length >= 0.6; verdicts.D1 = pass;
  log(`  pooled: high ${f1(mh)} low ${f1(ml)} difference ${f1(mh - ml)} (bar >= 2.00%); years positive ${posY}/${yy.length} => ${pass ? 'PASS' : 'FAIL'}`);
}
run(loadIndia(), 'INDIA');
global.gc?.();
run(loadUS(), 'US');
log('\nPASS cells: ' + (Object.entries(verdicts).filter(([, v]) => v).map(([k]) => k).join('; ') || 'none'));
writeFileSync('docs/replay/SHORTHZ-output.txt', out.join('\n') + '\n');
