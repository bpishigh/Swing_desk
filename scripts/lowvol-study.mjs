// LOWVOL study (docs/replay/LOWVOL-PREREG.md, registered and committed before the run). One run per market.
// Usage: node --max-old-space-size=7000 scripts/lowvol-study.mjs
import { loadIndia, loadUS } from './lib/study-harness.mjs';
import { writeFileSync } from 'node:fs';
const out = [], log = (s) => { console.log(s); out.push(s); };
const f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(2) + '%' : 'n/a');
function capWeights(vol, cap) { // inverse-vol weights capped at cap, excess spread over uncapped names
  const n = vol.length; let w = vol.map((v) => 1 / v); let s = w.reduce((a, b) => a + b, 0); w = w.map((x) => x / s);
  const fixed = new Array(n).fill(false);
  for (let it = 0; it < 50; it++) { let over = false; for (let i = 0; i < n; i++) if (!fixed[i] && w[i] > cap + 1e-12) { w[i] = cap; fixed[i] = true; over = true; }
    if (!over) break; const fs = w.reduce((a, x, i) => a + (fixed[i] ? x : 0), 0), free = w.reduce((a, x, i) => a + (fixed[i] ? 0 : 1 / vol[i]), 0);
    for (let i = 0; i < n; i++) if (!fixed[i]) w[i] = ((1 - fs) * (1 / vol[i])) / free; }
  return w;
}
function run(H, name) {
  const us = H.market === 'us', { dates, series, N, syms } = H, S = syms.length, side = us ? 0.002 : 0.0065;
  const c = syms.map((s) => series.get(s).c), v = syms.map((s) => series.get(s).v);
  log(`\n===== ${name} | ${S} symbols, ${N} sessions ${dates[0]} to ${dates[N - 1]} | cost ${f1(side)} per side =====`);
  // 20-session average traded value and liquidity at every date (computed on demand per rebalance date)
  const liqAt = (t) => { const L = []; for (let k = 0; k < S; k++) { const ck = c[k], vk = v[k]; if (!(ck[t] > 0)) continue; let sum = 0, cnt = 0; for (let i = t - 19; i <= t; i++) if (ck[i] > 0 && vk[i] >= 0) { sum += ck[i] * vk[i]; cnt++; }
      if (cnt < 14 || sum / cnt < H.floor) continue; const px = us ? ck[t] : H.openRaw(syms[k], t)?.[1]; if (!(px >= (us ? 5 : 20))) continue; L.push([k, sum / cnt]); } return L; };
  const first = us ? '2017-12-01' : '2012-03-01', rb = [];
  for (let t = 260; t < N - 1; t++) { if (dates[t] < first) continue; const m = +dates[t].slice(5, 7); if ([3, 6, 9, 12].includes(m) && dates[t + 1].slice(0, 7) !== dates[t].slice(0, 7)) rb.push(t); }
  const last = rb.filter((t) => dates[t] <= (us ? '2026-09-30' : '2026-09-30'));
  const plans = [];
  for (const t of last) {
    const L = liqAt(t); if (L.length < 100) continue; L.sort((a, b) => b[1] - a[1]); const pool = L.slice(0, 150).map((x) => x[0]);
    const vols = [], mom = [];
    for (const k of pool) { const ck = c[k]; let n = 0, s = 0, s2 = 0; for (let i = t - 251; i <= t; i++) { if (ck[i] > 0 && ck[i - 1] > 0) { const r = ck[i] / ck[i - 1] - 1; s += r; s2 += r * r; n++; } }
      if (n < 240) continue; const m = s / n, sd = Math.sqrt(Math.max(1e-12, (s2 - n * m * m) / (n - 1))); vols.push([k, sd]); if (ck[t - 21] > 0 && ck[t - 252] > 0) mom.push([k, ck[t - 21] / ck[t - 252] - 1]); }
    if (vols.length < 60) continue;
    vols.sort((a, b) => a[1] - b[1]); const lo = vols.slice(0, 30), w = capWeights(lo.map((x) => x[1]), 0.05);
    mom.sort((a, b) => b[1] - a[1]); const mm = mom.slice(0, 30);
    plans.push({ t, fill: t + 1, LV: lo.map((x, i) => [x[0], w[i]]), EW: pool.map((k) => [k, 1 / pool.length]), MOM: mm.map((x) => [x[0], 1 / mm.length]) });
  }
  const sim = (key) => {
    let val = 1, shares = new Map(); const daily = [], dts = []; let turn = [], px = (k, i) => { for (let j = i; j >= Math.max(0, i - 10); j--) if (c[k][j] > 0) return c[k][j]; return NaN; };
    for (let p = 0; p < plans.length; p++) { const pl = plans[p], endI = p + 1 < plans.length ? plans[p + 1].fill : N - 1, fi = pl.fill;
      // value just before the fill (shares drifted), then rebalance with cost
      const cur = new Map(); let tot = 0; for (const [k, sh] of shares) { const pv = px(k, fi) * sh; if (pv > 0) { cur.set(k, pv); tot += pv; } }
      if (p === 0) tot = val; const target = new Map(pl[key]); let tr = 0; const keys = new Set([...cur.keys(), ...target.keys()]);
      for (const k of keys) { const w0 = p === 0 ? 0 : (cur.get(k) ?? 0) / tot, w1 = target.get(k) ?? 0; tr += Math.abs(w1 - w0); }
      turn.push(tr / 2); const net = tot * (1 - side * tr); if (daily.length === 0) { /* start */ } else { daily[daily.length - 1] = daily[daily.length - 1]; }
      // day of fill: value reflects cost after the fill close
      if (p > 0) { const prevClose = tot; const r = net / prevClose - 1; if (daily.length) { daily[daily.length - 1] = (1 + daily[daily.length - 1]) * (1 + r) - 1; } }
      val = net; shares = new Map(); for (const [k, w1] of target) { const pp = px(k, fi); if (pp > 0) shares.set(k, (val * w1) / pp); }
      let prev = val; for (let i = fi + 1; i <= endI; i++) { let tv = 0; for (const [k, sh] of shares) { const pp = px(k, i); if (pp > 0) tv += pp * sh; } if (!(tv > 0)) tv = prev; daily.push(tv / prev - 1); dts.push(dates[i]); prev = tv; }
      val = prev; }
    return { daily, dts, turn };
  };
  const stat = (daily, dts, lo, hi) => { const r = []; for (let i = 0; i < daily.length; i++) if (dts[i] >= lo && dts[i] <= hi) r.push(daily[i]); if (r.length < 50) return null; let eq = 1, pk = 1, mdd = 0, s = 0, s2 = 0; for (const x of r) { eq *= 1 + x; pk = Math.max(pk, eq); mdd = Math.min(mdd, eq / pk - 1); s += x; s2 += x * x; }
    const m = s / r.length, sd = Math.sqrt((s2 - r.length * m * m) / (r.length - 1)); return { cagr: Math.pow(eq, 252 / r.length) - 1, vol: sd * Math.sqrt(252), sharpe: (m / sd) * Math.sqrt(252), mdd, tot: eq - 1, n: r.length }; };
  const R = { LV: sim('LV'), EW: sim('EW'), MOM: sim('MOM') };
  const dts = R.LV.dts, d0 = dts[0], d1 = dts[dts.length - 1], split = us ? '2022-01-01' : '2019-01-01';
  const corr = (a, b) => { const n = a.length; let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0; for (let i = 0; i < n; i++) { sa += a[i]; sb += b[i]; saa += a[i] * a[i]; sbb += b[i] * b[i]; sab += a[i] * b[i]; } return (sab / n - (sa / n) * (sb / n)) / Math.sqrt((saa / n - (sa / n) ** 2) * (sbb / n - (sb / n) ** 2)); };
  log(`rebalances ${plans.length}, first fill ${dates[plans[0].fill]}, last window ends ${d1}; average one-way turnover LV ${f1(R.LV.turn.slice(1).reduce((a, b) => a + b, 0) / (R.LV.turn.length - 1))}, EW ${f1(R.EW.turn.slice(1).reduce((a, b) => a + b, 0) / (R.EW.turn.length - 1))}, MOM ${f1(R.MOM.turn.slice(1).reduce((a, b) => a + b, 0) / (R.MOM.turn.length - 1))}`);
  const rows = {}; for (const [lab, lo, hi] of [['whole', d0, d1], [`first half (to ${split})`, d0, split], [`second half (from ${split})`, split, d1]]) { log(`\n${lab}`); rows[lab] = {}; for (const k of ['LV', 'EW', 'MOM']) { const s = stat(R[k].daily, R[k].dts, lo, hi); rows[lab][k] = s; if (s) log(`  ${k}: CAGR ${f1(s.cagr)} vol ${f1(s.vol)} Sharpe ${s.sharpe.toFixed(2)} max drawdown ${f1(s.mdd)}`); } }
  const ni = H.idxRet(d0, d1), yrs = (new Date(d1) - new Date(d0)) / 3.15576e10; log(`\nNifty-500-or-SPY index over the same dates: total ${f1(ni)} CAGR ${f1(Math.pow(1 + ni, 1 / yrs) - 1)}`);
  log(`correlation of daily returns: LV vs MOM ${corr(R.LV.daily, R.MOM.daily).toFixed(2)}, LV vs EW ${corr(R.LV.daily, R.EW.daily).toFixed(2)}`);
  const ys = [...new Set(dts.map((d) => d.slice(0, 4)))]; log('\nby calendar year (LV / EW / MOM, excess LV minus EW):'); for (const y of ys) { const s = ['LV', 'EW', 'MOM'].map((k) => stat(R[k].daily, R[k].dts, y + '-01-01', y + '-12-31')); if (s[0] && s[1] && s[2]) log(`  ${y}: ${f1(s[0].tot)} / ${f1(s[1].tot)} / ${f1(s[2].tot)} excess ${f1(s[0].tot - s[1].tot)}`); }
  if (!us) { const w = rows.whole, a = rows[`first half (to ${split})`], b = rows[`second half (from ${split})`], c1 = a.LV.sharpe > a.EW.sharpe && b.LV.sharpe > b.EW.sharpe, c2 = w.LV.mdd > w.EW.mdd, c3 = corr(R.LV.daily, R.MOM.daily) < 0.6, c4 = w.LV.cagr >= w.EW.cagr - 0.01;
    log(`\nBAR: (1) Sharpe higher in both halves ${c1 ? 'yes' : 'no'}; (2) smaller max drawdown ${c2 ? 'yes' : 'no'}; (3) correlation vs MOM below 0.6 ${c3 ? 'yes' : 'no'}; (4) CAGR within 1 point of EW ${c4 ? 'yes' : 'no'} => ${c1 && c2 && c3 && c4 ? 'PASS' : 'FAIL'}`); }
  else log('\nUS is information only: no pass or fail.');
}
const [which] = process.argv.slice(2);
if (which !== 'us') run(loadIndia(), 'LOWVOL India');
if (which === 'us' || !which) run(loadUS(), 'LOWVOL US (information only)');
writeFileSync(`docs/replay/LOWVOL-output${which === 'us' ? '-us' : ''}.txt`, out.join('\n') + '\n');
