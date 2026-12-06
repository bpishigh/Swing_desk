// INDEXDEL study (docs/replay/INDEXDEL-PREREG.md, registered and committed before the run). One run.
// Usage: node --max-old-space-size=7000 scripts/indexdel-study.mjs
import { loadIndia } from './lib/study-harness.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const out = [], log = (s) => { console.log(s); out.push(s); };
const pc = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const tstat = (a) => (a.length > 2 ? mean(a) / (sd(a) / Math.sqrt(a.length)) : NaN);
const H = loadIndia(), { dates, series, N } = H, HOLD = 120, COST = 0.013;
const d = JSON.parse(readFileSync('data/india/index-changes.json', 'utf8'));
const CORP = { '2019-08-28': ['GSKCONS', 'GRUH', 'ABB'], '2020-02-18': ['YESBANK'], '2020-08-20': ['ADANIPOWER', 'HEXAWARE', 'JUBILANT'] };
const drop = { promotion: 0, corp: 0, liquidity: 0, censored: 0, nodata: 0, unmatched: 0 }; let delistedEarly = 0;
const events = [];
const liquidAt = (k, t) => { const s = series.get(k); if (!(s.c[t] > 0)) return false; let sum = 0, cnt = 0; for (let i = t - 19; i <= t; i++) if (s.c[i] > 0 && s.v[i] >= 0) { sum += s.c[i] * s.v[i]; cnt++; } if (cnt < 14 || sum / cnt < H.floor) return false; const r = H.openRaw(k, t); return !!(r && r[1] >= 20); };
for (const r of d.releases) {
  const seen = new Map();
  const n50i = new Set(r.nifty50.included), n2i = new Set(r.next50.included);
  for (const [tier, list, key] of [['N50', r.nifty50.excluded, 'n50'], ['N2', r.next50.excluded, 'n2'], ['MID', r.midcap150.excluded, 'mid']]) for (const s of list) {
    if (key === 'n2' && n50i.has(s)) { drop.promotion++; continue; }
    if (key === 'mid' && (n50i.has(s) || n2i.has(s))) { drop.promotion++; continue; }
    if ((CORP[r.announced] ?? []).includes(s)) { drop.corp++; continue; }
    if (!seen.has(s)) seen.set(s, tier);
  }
  const e0 = dates.findIndex((x) => x > r.effective);
  for (const [s, tier] of seen) {
    if (!series.has(s)) { drop.unmatched++; continue; }
    const c = series.get(s).c, e = e0; let x = e + HOLD;
    if (x > N - 1) { drop.censored++; continue; }
    if (!(c[e] > 0)) { drop.nodata++; continue; }
    if (!liquidAt(s, e)) { drop.liquidity++; continue; }
    let early = false; if (!(c[x] > 0)) { let m = x; while (m > e && !(c[m] > 0)) m--; // last valid close; stopped trading
      let allGone = true; for (let i = x; i <= Math.min(N - 1, x + 20); i++) if (c[i] > 0) { allGone = false; break; } if (allGone) { early = true; x = m; } else { while (x > e && !(c[x] > 0)) x--; } }
    if (early) delistedEarly++;
    const ret = c[x] / c[e] - 1 - COST, bench = H.idxRet(dates[e], dates[x]);
    // equal-weight liquid-pool control over the same window
    let sum = 0, cnt = 0; for (const k of H.syms) { const ck = series.get(k).c; if (!(ck[e] > 0) || !(ck[Math.min(x, N - 1)] > 0)) continue; if (!liquidAt(k, e)) continue; sum += ck[x] / ck[e] - 1; cnt++; }
    const ew = cnt >= 50 ? sum / cnt : NaN;
    events.push({ s, tier, rel: r.announced, eff: r.effective, entry: dates[e], exit: dates[x], ret, bench, ew, ab: ret - bench, abEw: ret - ew - 0, early });
  }
}
log(`INDEXDEL | India | reviews ${d.releases.length} | events ${events.length} | dropped: promotion ${drop.promotion}, corporate action ${drop.corp}, liquidity ${drop.liquidity}, censored (exit after data end) ${drop.censored}, no entry price ${drop.nodata}, unmatched symbol ${drop.unmatched} | stopped trading before day 120: ${delistedEarly}`);
const rep = (lab, a) => { if (a.length < 3) { log(`  ${lab}: n ${a.length}`); return; } const srt = [...a].sort((p, q) => q.ab - p.ab), tot = a.reduce((s, x) => s + x.ab, 0);
  log(`  ${lab}: n ${a.length} | net ${pc(mean(a.map((x) => x.ret)))} median ${pc([...a].map((x) => x.ret).sort((p, q) => p - q)[a.length >> 1])} | Nifty 500 ${pc(mean(a.map((x) => x.bench)))} | abnormal vs index ${pc(mean(a.map((x) => x.ab)))} t ${tstat(a.map((x) => x.ab)).toFixed(2)} | vs EW pool control ${pc(mean(a.filter((x) => Number.isFinite(x.ew)).map((x) => x.ret - x.ew)))} | positive ${pc(a.filter((x) => x.ab > 0).length / a.length)} | ex best 2 ${pc((tot - srt[0].ab - srt[1].ab) / (a.length - 2))}`); };
log('\nall events'); rep('ALL', events);
const revs = [...new Set(events.map((e) => e.rel))].sort(); const rm = revs.map((r) => mean(events.filter((e) => e.rel === r).map((e) => e.ab)));
log(`review-clustered: ${revs.length} reviews, mean of review means ${pc(mean(rm))}, t ${tstat(rm).toFixed(2)}, reviews positive ${rm.filter((x) => x > 0).length}/${revs.length}`);
log('\nhalves (by effective date)'); rep('effective < 2022', events.filter((e) => e.eff < '2022-01-01')); rep('effective >= 2022', events.filter((e) => e.eff >= '2022-01-01'));
log('\nby tier (information)'); for (const t of ['N50', 'N2', 'MID']) rep(t, events.filter((e) => e.tier === t));
log('\nby review'); for (const r of revs) rep(r, events.filter((e) => e.rel === r));
const A = events, ab = A.map((e) => e.ab), abEw = A.filter((e) => Number.isFinite(e.ew)).map((e) => e.ret - e.ew);
const srt = [...ab].sort((a, b) => b - a), ex2 = (ab.reduce((s, x) => s + x, 0) - srt[0] - srt[1]) / (ab.length - 2);
const h1 = events.filter((e) => e.eff < '2022-01-01').map((e) => e.ab), h2 = events.filter((e) => e.eff >= '2022-01-01').map((e) => e.ab);
const bar = [['1 mean abnormal > 0 and t > 2', mean(ab) > 0 && tstat(ab) > 2], ['2 review-clustered t > 1.65', tstat(rm) > 1.65], ['3 both halves positive', mean(h1) > 0 && mean(h2) > 0], ['4 vs EW liquid control > 0', mean(abEw) > 0], ['5 ex best 2 > 0', ex2 > 0]];
log('\nBAR'); for (const [n, ok] of bar) log(`  ${n}: ${ok ? 'yes' : 'NO'}`); log(`VERDICT: ${bar.every((b) => b[1]) ? 'PASS' : 'FAIL'}`);
writeFileSync('docs/replay/INDEXDEL-output.txt', out.join('\n') + '\n');
