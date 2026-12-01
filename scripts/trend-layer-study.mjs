// TREND-LAYER study. Rules: docs/replay/TREND-LAYER-PREREG.md (registered before this run). One run. Usage: node scripts/trend-layer-study.mjs
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

// ---------- loaders: each returns { dates: [...], px: {name: {date: close}} } ----------
function loadIndia() {
  const px = { N50: {}, MID: {}, GOLD: {} };
  for (const f of readdirSync('data/india/idx-hist').filter((x) => /^idx-\d{4}\.json$/.test(x))) {
    const j = JSON.parse(readFileSync('data/india/idx-hist/' + f, 'utf8'));
    for (const [k, series] of Object.entries(j)) {
      const key = k.toLowerCase() === 'nifty 50' ? 'N50' : k.toLowerCase() === 'nifty midcap 100' ? 'MID' : null; if (!key) continue;
      for (const [d, r] of Object.entries(series)) px[key][d] = r[3];
    }
  }
  const gold = {};
  for (const dir of ['bhav-pre2020', 'bhav-hist']) for (const f of readdirSync('data/india/' + dir).filter((x) => /^\d{4}-\d\d-\d\d\.json\.gz$/.test(x))) {
    const d = JSON.parse(gunzipSync(readFileSync(`data/india/${dir}/${f}`))); const r = d.rows.GOLDBEES; if (r) gold[d.date] = r[5];
  }
  for (const dir of ['data/india/prices-hist', 'site/pm-data/prices']) for (const f of readdirSync(dir).filter((x) => /^\d{4}-\d\d\.json$/.test(x)).sort()) {
    const d = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')); const a = d.px.GOLDBEES; if (a) d.dates.forEach((dt, i) => { if (a[i] != null) gold[dt] = a[i]; });
  }
  // unit re-denominations: a one-day ratio below 0.35 or above 2.8 is a unit change, not a price move; splice back-adjust and list them
  const ds = Object.keys(gold).sort(); const events = []; let adj = 1; const out = {};
  for (let i = ds.length - 1; i >= 0; i--) { out[ds[i]] = gold[ds[i]] * adj; if (i > 0) { const r = gold[ds[i]] / gold[ds[i - 1]]; if (r > 2.8 || r < 0.35) { events.push([ds[i], r]); adj *= r; } } }
  px.GOLD = out;
  return { px, dates: Object.keys(px.N50).sort(), events, cashAnnual: () => 0.06 };
}
function loadUS() {
  const px = {};
  for (const s of ['SPY', 'EFA', 'IEF', 'GLD']) { const j = JSON.parse(gunzipSync(readFileSync(`data/us/hist-bench/${s}.json.gz`))); px[s] = Object.fromEntries(j.bars.map((b) => [b[0], b[1]])); }
  const cr = JSON.parse(readFileSync('data/us/hist-bench/_DGS3MO.json', 'utf8')).series; const cd = Object.keys(cr).sort();
  let ci = 0, last = 0.02; const cmap = {};
  for (const d of Object.keys(px.SPY).sort()) { while (ci < cd.length && cd[ci] <= d) last = cr[cd[ci++]] / 100; cmap[d] = last; }
  return { px, dates: Object.keys(px.SPY).sort(), events: [], cashAnnual: (d) => cmap[d] ?? last };
}

// ---------- engine ----------
function run(M, assets, N, cost, startSplit) {
  const { px, dates } = M; const K = assets.length;
  const close = {}; let carried = 0, firstAll = null;
  for (const a of assets) { close[a] = []; let l = null; for (const d of dates) { const v = px[a][d]; if (v != null) l = v; else if (l != null) carried++; close[a].push(l); } }
  const T = dates.length;
  const monthEnd = []; for (let t = 0; t < T; t++) if (t === T - 1 || dates[t].slice(0, 7) !== dates[t + 1].slice(0, 7)) monthEnd.push(t);
  const meIdx = (t) => monthEnd.indexOf(t);
  // first month-end with 12 month-ends in which every asset exists
  let startSig = null; for (let m = 11; m < monthEnd.length; m++) { const ok = assets.every((a) => { for (let q = m - 11; q <= m; q++) if (close[a][monthEnd[q]] == null) return false; return true; }); if (ok) { startSig = monthEnd[m]; break; } }
  const up = (a, t) => { const m = meIdx(t); if (m < N - 1) return null; let s = 0; for (let q = m - N + 1; q <= m; q++) s += close[a][monthEnd[q]]; return close[a][t] > s / N; };
  const t0 = startSig + 1;
  const arms = {};
  const mk = (name, getW) => {
    let units = Object.fromEntries(assets.map((a) => [a, 0])), cash = 100, pend = null, turn = 0; const val = [], expo = []; let sumW = Object.fromEntries(assets.map((a) => [a, 0])), nW = 0;
    for (let t = t0; t < T; t++) {
      cash *= 1 + M.cashAnnual(dates[t]) / 252;
      const V = () => cash + assets.reduce((s, a) => s + units[a] * close[a][t], 0);
      if (t === t0 && pend === null) pend = getW(startSig);
      if (pend) { const v = V(); let tr = 0; for (const a of assets) { const tgt = v * pend[a], cur = units[a] * close[a][t]; tr += Math.abs(tgt - cur); units[a] = tgt / close[a][t]; } cash = v - assets.reduce((s, a) => s + units[a] * close[a][t], 0) - tr * cost; turn += tr / v; for (const a of assets) sumW[a] += pend[a]; nW++; pend = null; }
      if (t < T - 1 && meIdx(t) >= 0 && monthEnd.includes(t) && t >= startSig) pend = getW(t);
      const v = V(); val.push({ d: dates[t], v }); expo.push(1 - cash / v);
    }
    arms[name] = { val, turn, avgW: Object.fromEntries(assets.map((a) => [a, nW ? sumW[a] / nW : 0])), avgExpo: expo.reduce((s, x) => s + x, 0) / expo.length };
  };
  mk('hold', () => Object.fromEntries(assets.map((a) => [a, 1 / K])));
  mk('trend', (t) => Object.fromEntries(assets.map((a) => [a, up(a, t) ? 1 / K : 0])));
  const avgW = arms.trend.avgW; mk('static', () => ({ ...avgW }));
  return { arms, start: dates[t0], carried, K };
}
const stats = (val, from, to) => {
  const r = val.filter((p) => p.d >= from && p.d <= to); if (r.length < 30) return null;
  const days = (Date.parse(r.at(-1).d) - Date.parse(r[0].d)) / 864e5, cagr = Math.pow(r.at(-1).v / r[0].v, 365.25 / days) - 1;
  let hi = r[0].v, dd = 0; const rets = []; for (let i = 0; i < r.length; i++) { hi = Math.max(hi, r[i].v); dd = Math.min(dd, r[i].v / hi - 1); if (i) rets.push(r[i].v / r[i - 1].v - 1); }
  const mu = rets.reduce((s, x) => s + x, 0) / rets.length, vol = Math.sqrt(rets.reduce((s, x) => s + (x - mu) ** 2, 0) / (rets.length - 1)) * Math.sqrt(252);
  const years = {}; for (const p of r) { const y = p.d.slice(0, 4); (years[y] ??= [p, p])[1] = p; }
  const yr = {}; let prev = r[0].v; for (const y of Object.keys(years).sort()) { yr[y] = years[y][1].v / prev - 1; prev = years[y][1].v; }
  return { cagr, vol, dd, calmar: cagr / Math.abs(dd), yr, worstYear: Math.min(...Object.values(yr)) };
};
const P = (x) => (x * 100).toFixed(1) + '%';
const out = [];
const log = (s) => { console.log(s); out.push(s); };

const markets = [
  ['India', loadIndia(), ['N50', 'MID', 'GOLD'], ['N50', 'GOLD'], 0.003, '2019-01-01'],
  ['US', loadUS(), ['SPY', 'EFA', 'IEF', 'GLD'], ['SPY', 'GLD'], 0.001, '2016-01-01'],
];
const verdicts = {};
for (const [name, M, set, set2, cost, split] of markets) {
  log(`\n===== ${name} | gold unit events: ${JSON.stringify(M.events)} =====`);
  const rules = [['BASE 10m', set, 10], ['V1 12m', set, 12], ['V2 two assets 10m', set2, 10]];
  for (const [label, assets, N] of rules) {
    const r = run(M, assets, N, cost), last = r.arms.hold.val.at(-1).d;
    log(`\n-- ${name} ${label} | assets ${assets.join('+')} | window ${r.start}..${last} | carried-forward quotes ${r.carried}`);
    const r2 = run(M, assets, N, cost * 2);
    const win = [['full', r.start, last], ['first half', r.start, split.replace(/-01-01$/, '-01-01') > r.start ? new Date(Date.parse(split) - 864e5).toISOString().slice(0, 10) : r.start], ['second half', split, last]];
    const res = {};
    for (const [wn, a, b] of win) {
      for (const arm of ['hold', 'trend', 'static']) { const s = stats(r.arms[arm].val, a, b); if (!s) continue; res[`${wn}|${arm}`] = s; }
      const h = res[`${wn}|hold`], t = res[`${wn}|trend`], st = res[`${wn}|static`];
      if (h && t) log(`${wn.padEnd(11)} hold CAGR ${P(h.cagr)} vol ${P(h.vol)} maxDD ${P(h.dd)} Calmar ${h.calmar.toFixed(2)} worstYr ${P(h.worstYear)} | trend CAGR ${P(t.cagr)} vol ${P(t.vol)} maxDD ${P(t.dd)} Calmar ${t.calmar.toFixed(2)} worstYr ${P(t.worstYear)} | static CAGR ${P(st.cagr)} maxDD ${P(st.dd)}`);
    }
    const t2 = stats(r2.arms.trend.val, r.start, last), h2 = stats(r2.arms.hold.val, r.start, last);
    log(`double cost: trend CAGR ${P(t2.cagr)} vs hold ${P(h2.cagr)} | avg exposure trend ${P(r.arms.trend.avgExpo)} | turnover/yr trend ${(r.arms.trend.turn / ((Date.parse(last) - Date.parse(r.start)) / 365.25 / 86400000)).toFixed(2)}x hold ${(r.arms.hold.turn / ((Date.parse(last) - Date.parse(r.start)) / 365.25 / 86400000)).toFixed(2)}x`);
    log('by-year trend minus hold: ' + Object.keys(res['full|trend'].yr).map((y) => `${y} ${((res['full|trend'].yr[y] - res['full|hold'].yr[y]) * 100).toFixed(1)}`).join(', '));
    if (label === 'BASE 10m') {
      const F = (k) => res[`full|${k}`], c1 = Math.abs(F('trend').dd) <= (2 / 3) * Math.abs(F('hold').dd), c2 = F('trend').cagr >= F('hold').cagr - 0.02,
        c3 = ['first half', 'second half'].every((w) => res[`${w}|trend`].dd > res[`${w}|hold`].dd), c4 = F('trend').dd > F('static').dd;
      verdicts[name] = { c1, c2, c3, c4, pass: c1 && c2 && c3 && c4 };
      log(`BAR ${name}: (1) DD <= 2/3 of hold ${c1} | (2) CAGR within 2 pts ${c2} | (3) lower DD in both halves ${c3} | (4) DD below same-exposure static ${c4} => ${verdicts[name].pass ? 'PASS' : 'FAIL'}`);
    }
  }
}
const v = verdicts; log(`\nVERDICT: ${v.India.pass && v.US.pass ? 'PASS (both markets)' : v.India.pass ? 'India only (unconfirmed)' : v.US.pass ? 'US only (unconfirmed)' : 'FAIL (neither market)'}`);
writeFileSync('docs/replay/TREND-LAYER-output.txt', out.join('\n') + '\n');
