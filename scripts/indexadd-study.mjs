// INDEXADD study (docs/replay/INDEXADD-PREREG.md, registered and committed before the run). One run.
// Usage: node --max-old-space-size=7000 scripts/indexadd-study.mjs
import { loadIndia } from './lib/study-harness.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const out = [], log = (s) => { console.log(s); out.push(s); };
const pc = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const tstat = (a) => (a.length > 2 ? mean(a) / (sd(a) / Math.sqrt(a.length)) : NaN);
const H = loadIndia(), { dates, series, N } = H, COST = 0.013;
const d = JSON.parse(readFileSync('data/india/index-changes.json', 'utf8'));
const CORP = { '2020-02-18': ['YESBANK'] };   // reconstruction; none other named as merger/demerger additions in the notes
const drop = { demotion: 0, corp: 0, history: 0, liquidity: 0, short: 0, nodata: 0, unmatched: 0 }; const events = [];
const liquidAt = (k, t) => { const s = series.get(k); if (!(s.c[t] > 0)) return false; let sum = 0, cnt = 0; for (let i = t - 19; i <= t; i++) if (s.c[i] > 0 && s.v[i] >= 0) { sum += s.c[i] * s.v[i]; cnt++; } if (cnt < 14 || sum / cnt < H.floor) return false; const r = H.openRaw(k, t); return !!(r && r[1] >= 20); };
const lastOnOrBefore = (D) => { let i = dates.length - 1; while (i > 0 && dates[i] > D) i--; return i; };
for (const r of d.releases) {
  const ex50 = new Set(r.nifty50.excluded), ex2 = new Set(r.next50.excluded), seen = new Map();
  for (const [tier, list] of [['N50', r.nifty50.included], ['N2', r.next50.included], ['MID', r.midcap150.included]]) for (const s of list) {
    if (tier === 'N2' && ex50.has(s)) { drop.demotion++; continue; }
    if (tier === 'MID' && (ex50.has(s) || ex2.has(s))) { drop.demotion++; continue; }
    if ((CORP[r.announced] ?? []).includes(s)) { drop.corp++; continue; }
    if (!seen.has(s)) seen.set(s, tier);
  }
  const a = dates.findIndex((x) => x > r.announced), x = lastOnOrBefore(r.closeOf);
  for (const [s, tier] of seen) {
    if (!series.has(s)) { drop.unmatched++; continue; }
    const c = series.get(s).c, e = a;
    if (!(c[e] > 0) || !(c[x] > 0)) { drop.nodata++; continue; }
    let hist = 0; for (let i = e - 1; i >= Math.max(0, e - 260); i--) if (c[i] > 0) hist++; if (hist < 255) { drop.history++; continue; }
    if (!liquidAt(s, e)) { drop.liquidity++; continue; }
    if (x - e < 5) { drop.short++; continue; }
    const ret = c[x] / c[e] - 1 - COST, bench = H.idxRet(dates[e], dates[x]); let sum = 0, cnt = 0;
    for (const k of H.syms) { const ck = series.get(k).c; if (!(ck[e] > 0) || !(ck[x] > 0) || !liquidAt(k, e)) continue; sum += ck[x] / ck[e] - 1; cnt++; }
    const ew = cnt >= 50 ? sum / cnt : NaN, jump = c[e] > 0 && c[e - 1] > 0 ? c[e] / c[e - 1] - 1 : NaN;
    events.push({ s, tier, rel: r.announced, eff: r.effective, entry: dates[e], exit: dates[x], hold: x - e, ret, bench, ew, ab: ret - bench, jump });
  }
}
log(`INDEXADD | India | reviews ${d.releases.length} | events ${events.length} | dropped: demotion ${drop.demotion}, corporate action ${drop.corp}, short history ${drop.history}, liquidity ${drop.liquidity}, window under 5 sessions ${drop.short}, no price ${drop.nodata}, unmatched ${drop.unmatched} | mean hold ${mean(events.map((e) => e.hold)).toFixed(1)} sessions`);
const rep = (lab, a) => { if (a.length < 3) { log(`  ${lab}: n ${a.length}`); return; } const srt = [...a].sort((p, q) => q.ab - p.ab), tot = a.reduce((s, x) => s + x.ab, 0);
  log(`  ${lab}: n ${a.length} | net ${pc(mean(a.map((x) => x.ret)))} median ${pc([...a].map((x) => x.ret).sort((p, q) => p - q)[a.length >> 1])} | Nifty 500 ${pc(mean(a.map((x) => x.bench)))} | abnormal ${pc(mean(a.map((x) => x.ab)))} t ${tstat(a.map((x) => x.ab)).toFixed(2)} | vs EW control ${pc(mean(a.filter((x) => Number.isFinite(x.ew)).map((x) => x.ret - x.ew)))} | positive ${pc(a.filter((x) => x.ab > 0).length / a.length)} | ex best 2 ${pc((tot - srt[0].ab - srt[1].ab) / (a.length - 2))}`); };
log('\nall events'); rep('ALL', events);
const revs = [...new Set(events.map((e) => e.rel))].sort(), rm = revs.map((r) => mean(events.filter((e) => e.rel === r).map((e) => e.ab)));
log(`review-clustered: ${revs.length} reviews, mean of review means ${pc(mean(rm))}, t ${tstat(rm).toFixed(2)}, positive ${rm.filter((x) => x > 0).length}/${revs.length}`);
log(`information: mean announcement-session return left behind (announce close to entry close) ${pc(mean(events.map((e) => e.jump).filter(Number.isFinite)))}`);
log('\nhalves'); rep('effective < 2022', events.filter((e) => e.eff < '2022-01-01')); rep('effective >= 2022', events.filter((e) => e.eff >= '2022-01-01'));
log('\nby tier (information)'); for (const t of ['N50', 'N2', 'MID']) rep(t, events.filter((e) => e.tier === t));
log('\nby review'); for (const r of revs) rep(r, events.filter((e) => e.rel === r));
const ab = events.map((e) => e.ab), abEw = events.filter((e) => Number.isFinite(e.ew)).map((e) => e.ret - e.ew), srt = [...ab].sort((a, b) => b - a), ex2 = (ab.reduce((s, x) => s + x, 0) - srt[0] - srt[1]) / (ab.length - 2);
const h1 = events.filter((e) => e.eff < '2022-01-01').map((e) => e.ab), h2 = events.filter((e) => e.eff >= '2022-01-01').map((e) => e.ab);
const bar = [['1 mean abnormal > 0 and t > 2', mean(ab) > 0 && tstat(ab) > 2], ['2 review-clustered t > 1.65', tstat(rm) > 1.65], ['3 both halves positive', mean(h1) > 0 && mean(h2) > 0], ['4 vs EW liquid control > 0', mean(abEw) > 0], ['5 ex best 2 > 0', ex2 > 0]];
log('\nBAR'); for (const [n, ok] of bar) log(`  ${n}: ${ok ? 'yes' : 'NO'}`); log(`VERDICT: ${bar.every((b) => b[1]) ? 'PASS' : 'FAIL'}`);
writeFileSync('docs/replay/INDEXADD-output.txt', out.join('\n') + '\n');
