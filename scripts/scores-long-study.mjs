// SCORES-LONG study (docs/replay/SCORES-LONG-PREREG.md, registered and committed before the run). One run. Same scores as scores-study.mjs; horizons 3, 6, 12, 24 months; starts from 2012 (needs --pre).
// Data loading is the Batch A replay's (scripts/replay-batch-a.mjs), so the company figures are the same point-in-time table the books use.
// Usage: node --max-old-space-size=7000 scripts/scores-long-study.mjs --pre
import { isMonthStart } from '../src/engine/first-wave.ts';
import { qualityRanked, pct } from '../src/engine/batch-a.ts';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const FROM = arg('from', '2012-01-01');
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildHistories } from '../src/ingest/us-scan.ts';
import { resolveHistory, toDays, asOfHistories } from '../src/backtest/india-asof.ts';
import { eligible, BASE, tierCost } from '../src/backtest/ind-base.ts';
import { asOfResults } from '../src/engine/filings-asof.ts';
import { computeFeatures } from '../src/engine/fundamentals-asof.ts';

const R = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d);
BASE.universe = 500;

const raw = [];
for (const f of readdirSync('data/india/bhav-hist').filter((x) => x.endsWith('.json.gz')).sort()) raw.push(JSON.parse(gunzipSync(readFileSync('data/india/bhav-hist/' + f))));
if (process.argv.includes('--pre')) for (const f of readdirSync('data/india/bhav-pre2020').filter((x) => x.endsWith('.json.gz')).sort()) raw.push(JSON.parse(gunzipSync(readFileSync('data/india/bhav-pre2020/' + f))));
for (const f of readdirSync('data/india/bhav').filter((x) => /^\d{4}-\d\d-\d\d\.json$/.test(x)).sort()) raw.push(R('data/india/bhav/' + f));
raw.sort((a, b) => (a.date < b.date ? -1 : 1));
const uniq = raw.filter((d, i) => i === 0 || d.date !== raw[i - 1].date);
const actions = [...(process.argv.includes('--pre') ? R('data/india/corp-actions-history-pre2019.json', []) : []), ...R('data/india/corp-actions-history.json', []), ...R('data/india/corp-actions.json', [])];
const ov = { ...R('data/india/corp-action-overrides-hist.json', {}), ...R('data/india/corp-action-overrides.json', {}) };
const res = resolveHistory(uniq, actions, ov), days = toDays(uniq), dates = days.map((d) => d.date);
const industry = R('data/india/segments.json', {}).industry ?? {}, names = R('data/names.json', { india: {} }).india ?? {}, allowed = new Set(Object.keys(industry));
for (const d of days) for (const r of d.rows) allowed.add(r[0]);
const isCo = (sym) => sym in industry || sym in names;
const FH = buildHistories(days, res.splits, allowed), series = FH.series;
const ents = R('data/india/entities.json').entities, bySym = new Map();
for (const e of ents) for (const u of e.symbols) { const a = bySym.get(u.symbol) || []; a.push([u, e]); bySym.set(u.symbol, a); }
const entityOf = (sym, D) => { const a = bySym.get(sym); if (!a) return null; return (a.find(([u]) => (u.from == null || u.from <= D) && (u.to == null || u.to >= D)) || a[a.length - 1])[1]; };
const splitsOf = new Map(); for (const [sym, date, factor] of res.splits) { const a = splitsOf.get(sym) || []; a.push({ date, factor }); splitsOf.set(sym, a); }
const stores = new Map();   // entity id -> {facts, days:Set}
const storeOf = (e) => { if (stores.has(e.id)) return stores.get(e.id); const p = `data/india/filings/${e.id}.json.gz`; let o = null;
  if (existsSync(p)) { const s = JSON.parse(gunzipSync(readFileSync(p))); const facts = s.results.filter((y) => y.asOf).map((y) => ({ entity: e.id, period: y.period, basis: y.basis, asOf: y.asOf, revision: y.revision ?? 0, fields: y.fields, ytd: y.ytd, format: y.format, extra: y.extra })); o = { facts, days: new Set(facts.filter((f) => !f.revision).map((f) => f.asOf.slice(0, 10))) }; }
  stores.set(e.id, o); return o; };

const rowsNow = {}, entNow = {};   // sym -> features
const featuresFor = (sym, D, t) => { const e = entityOf(sym, D); if (!e) return null; const st = storeOf(e); if (!st) return null;
  const view = asOfResults(st.facts, e.id, D, { limit: 40, events: e.events }); const close = days[t].rows.find ? null : null; void close;
  const r = rawRow(sym, t); return computeFeatures(view, r, (splitsOf.get(sym) ?? []).filter((s) => s.date <= D)); };
const rawIdx = days.map((d) => { const m = new Map(); for (const r of d.rows) m.set(r[0], r); return m; });
const rawRow = (sym, t) => rawIdx[t].get(sym)?.[1] ?? null;   // unadjusted close that night
const openAt = (sym, t) => { const r = uniq[t]?.rows?.[sym]; return r && r[2] > 0 ? r[2] : NaN; };
const ageAt = (sym, t) => { const s = series.get(sym); if (!s) return 0; for (let k = t; k >= Math.max(0, t - 30); k--) if (s.c[k] > 0) return t - k; return 31; };
const pxAt = (sym, t) => { const s = series.get(sym); if (!s) return NaN; for (let k = t; k >= Math.max(0, t - 400); k--) if (s.c[k] > 0) return s.c[k]; return NaN; };
// ---------------------------------------------------------------- study
const out = [], log = (s) => { console.log(s); out.push(s); };
const pc = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const tstat = (a) => (a.length > 2 ? mean(a) / (sd(a) / Math.sqrt(a.length)) : NaN);
const N = dates.length, COST = 0.013, HS = [3, 6, 12, 24], KEYS = ['T', 'F', 'C', 'S1', 'S2'], QN = 5;
const starts = []; for (let t = 1; t < N; t++) if (dates[t] >= FROM && isMonthStart(dates, t)) starts.push(t);
const cl = (sym) => series.get(sym)?.c;
const ok = (v) => typeof v === 'number' && Number.isFinite(v);
const months = [];
for (let mi = 0; mi < starts.length; mi++) {
  const t = starts[mi], e = t + 1; if (mi + 3 >= starts.length) break;   // at least a 3-month horizon must exist
  const D = dates[t], hist = asOfHistories(days.slice(0, t + 1), t, res, allowed);
  const el = eligible(hist, t, BASE.skip).filter((p) => isCo(p.sym)).map((p) => ({ sym: p.sym, value: p.value }));
  const fund = {}; if (D >= '2019-09-01') for (const n of el) { const f = featuresFor(n.sym, D, t); if (f) fund[n.sym] = f; }
  const q = new Map(qualityRanked({ el, fund, group: (s) => industry[s] ?? null }).map((r) => [r.sym, r.s]));
  const T = new Map();
  for (const n of el) { const c = cl(n.sym); if (!c || !(c[t] > 0) || t < 260) continue; let nvalid = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0) nvalid++; if (nvalid < 240) continue;
    let sma = 0, cnt = 0, hi = 0; for (let i = t - 199; i <= t; i++) if (c[i] > 0) { sma += c[i]; cnt++; } for (let i = t - 251; i <= t; i++) if (c[i] > hi) hi = c[i];
    let s1 = 0, s2 = 0, m = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0 && c[i - 1] > 0) { const r = c[i] / c[i - 1] - 1; s1 += r; s2 += r * r; m++; }
    const mu = s1 / m, vol = Math.sqrt(Math.max(1e-12, (s2 - m * mu * mu) / (m - 1)));
    T.set(n.sym, { trend: cnt >= 150 ? c[t] / (sma / cnt) - 1 : null, mom: c[t - 21] > 0 && c[t - 252] > 0 ? c[t - 21] / c[t - 252] - 1 : null, high: hi > 0 ? c[t] / hi : null, vol: -vol, r126: c[t - 126] > 0 ? c[t] / c[t - 126] - 1 : null }); }
  const byInd = new Map(); for (const [s, v] of T) { const g = industry[s]; if (g && ok(v.r126)) { const a = byInd.get(g) ?? []; a.push([s, v.r126]); byInd.set(g, a); } }
  for (const [s, v] of T) { const g = industry[s], peers = g ? (byInd.get(g) ?? []).filter(([p]) => p !== s) : []; v.ind = peers.length >= 5 ? mean(peers.map((p) => p[1])) : null; }
  const F = new Map();
  for (const n of el) { const f = fund[n.sym]; if (!f) continue;
    F.set(n.sym, { qual: q.get(n.sym) ?? null, val: ok(f.earningsYield) && f.earningsYield > 0 && ok(f.ttm.pat) && f.ttm.pat > 0 ? f.earningsYield : null, rev: ok(f.growth.revenue) ? f.growth.revenue : null, pbt: ok(f.growth.pbtPre) ? f.growth.pbtPre : null, dil: ok(f.shares) && ok(f.sharesYearAgoRolled) && f.sharesYearAgoRolled > 0 && !f.sharesFlag ? -(f.shares / f.sharesYearAgoRolled - 1) : null }); }
  const score = (M, keys, minParts) => { const pools = Object.fromEntries(keys.map((k) => [k, [...M.values()].map((v) => v[k]).filter(ok)])); const r2 = new Map(), parts2 = new Map();
    for (const [s, v] of M) { const pp = keys.filter((k) => ok(v[k])).map((k) => [k, pct(pools[k], v[k])]); if (pp.length >= minParts) { r2.set(s, mean(pp.map((p) => p[1]))); parts2.set(s, Object.fromEntries(pp)); } } return [r2, parts2]; };
  const [tech, tparts] = score(T, ['trend', 'mom', 'high', 'ind', 'vol'], 4), [fundS, fparts] = score(F, ['qual', 'val', 'rev', 'pbt', 'dil'], 3);
  const comb = new Map(); for (const [s, a] of tech) if (fundS.has(s)) comb.set(s, (a + fundS.get(s)) / 2);
  const [s1] = score(T, ['high'], 1), [s2] = score(T, ['mom'], 1);
  const fwd = {}; for (const H of HS) { const x = starts[mi + H] === undefined ? null : starts[mi + H] + 1; if (x === null || x > N - 1) continue; const m = new Map();
    for (const n of el) { const c = cl(n.sym); if (!c || !(c[e] > 0)) continue; let xx = x; while (xx > e && !(c[xx] > 0)) xx--; if (xx === e) continue; m.set(n.sym, c[xx] / c[e] - 1); } fwd[H] = m; }
  months.push({ D, mi, year: D.slice(0, 4), scores: { T: tech, F: fundS, C: comb, S1: s1, S2: s2 }, tparts, fparts, fwd });
}
log(`SCORES-LONG | India | start months ${months.length} (${months[0].D} to ${months.at(-1).D})`);
// staggered books: for horizon H, start month mi pairs with the book that started H months earlier (same offset) for turnover
const byMi = new Map(months.map((m) => [m.mi, m])), RR = {};
for (const H of HS) for (const key of KEYS) { const rows = [];
  for (const m of months) { const f = m.fwd[H]; if (!f) continue; const sc = [...m.scores[key]].filter(([s]) => f.has(s)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), n = sc.length; if (n < 50) continue;
    const g = Array.from({ length: QN }, () => []); sc.forEach(([s], i) => g[Math.min(QN - 1, Math.floor((i * QN) / n))].push(s)); const r = (a) => mean(a.map((s) => f.get(s))), ew = mean(sc.map(([s]) => f.get(s)));
    const prev = byMi.get(m.mi - H), pq = prev?.q5?.[key], q5 = new Set(g[0]); const fresh = pq ? [...q5].filter((s) => !pq.has(s)).length / q5.size : 1; (m.q5 ??= {})[key] = q5;
    rows.push({ D: m.D, year: m.year, n, ew, q: g.map(r).reverse(), q5: r(g[0]), q1: r(g[QN - 1]), fresh, gross: r(g[0]) - ew, net: r(g[0]) - ew - fresh * COST }); }
  RR[`${key}${H}`] = rows; }
const byYear = (rows, f) => { const m = new Map(); for (const r of rows) { const a = m.get(r.year) ?? []; a.push(f(r)); m.set(r.year, a); } return [...m].map(([y, a]) => [y, mean(a)]); };
const NAME = { T: 'technical', F: 'fundamental', C: 'combined', S1: '52-week-high alone', S2: 'momentum alone' };
const V = {};
for (const H of HS) { log(`\n=== horizon ${H} months${H === 12 ? ' (PRIMARY)' : ' (information)'} ===`);
  for (const key of KEYS) { const rows = RR[`${key}${H}`]; if (!rows.length) continue; const yn = byYear(rows, (r) => r.net), ys = byYear(rows, (r) => r.q5 - r.q1), qm = [0, 1, 2, 3, 4].map((i) => mean(rows.map((r) => r.q[i])));
    const steps = [0, 1, 2, 3].filter((i) => qm[i + 1] > qm[i]).length, yv = yn.map((x) => x[1]), posYears = yv.filter((v) => v > 0).length / yv.length;
    const split = key === 'T' || key === 'S1' || key === 'S2' ? '2019' : '2023', h1 = yn.filter(([y]) => y < split).map((x) => x[1]), h2 = yn.filter(([y]) => y >= split).map((x) => x[1]);
    const best = Math.max(...yv), exBest = (yv.reduce((a, b) => a + b, 0) - best) / (yv.length - 1);
    log(`${key} ${NAME[key]}: start months ${rows.length}, years ${yn.length} | Q1..Q5 mean ${qm.map(pc).join(' ')} | EW ${pc(mean(rows.map((r) => r.ew)))} | Q5 minus EW gross ${pc(mean(rows.map((r) => r.gross)))}, net ${pc(mean(rows.map((r) => r.net)))} (year t ${tstat(yv).toFixed(2)}, positive years ${pc(posYears)}) | Q5-Q1 ${pc(mean(rows.map((r) => r.q5 - r.q1)))} (year t ${tstat(ys.map((x) => x[1])).toFixed(2)}) | turnover ${pc(mean(rows.map((r) => r.fresh)))} per period`);
    if (H === 12) { log(`    net excess by start year: ${yn.map(([y, v]) => `${y} ${pc(v)}`).join(', ')}`); V[key] = { mean: mean(rows.map((r) => r.net)), b1: mean(rows.map((r) => r.net)) > 0 && posYears >= 2 / 3 && tstat(yv) > 1.65, b2: mean(rows.map((r) => r.q5 - r.q1)) > 0 && tstat(ys.map((x) => x[1])) > 1.65, b3: steps >= 3, b4: mean(h1) > 0 && mean(h2) > 0, b5: exBest > 0, rows }; } } }
const common = (a, b) => { const A = new Map(RR[a].map((r) => [r.D, r])), B = RR[b].filter((r) => A.has(r.D)); return [mean(B.map((r) => A.get(r.D).net)), mean(B.map((r) => r.net))]; };
log('\nBAR at 12 months (1 mean>0, 2/3 of years positive, year t>1.65; 2 Q5-Q1 year t>1.65; 3 monotone; 4 both halves; 5 ex best year)');
for (const key of ['T', 'F', 'C']) { const v = V[key]; if (!v) { log(`  ${key}: no data`); continue; } log(`  ${key} ${NAME[key]}: ${[v.b1, v.b2, v.b3, v.b4, v.b5].map((b, i) => `${i + 1}:${b ? 'yes' : 'NO'}`).join(' ')}`); }
const [cT, tC] = common('C12', 'T12'), [cF, fC] = common('C12', 'F12'), [cS, sC] = common('C12', 'S212');
log(`  C vs others on the same start months: C ${pc(cT)} vs T ${pc(tC)}; C ${pc(cF)} vs F ${pc(fC)}; C ${pc(cS)} vs S2 ${pc(sC)}`);
const cBeat = V.C && cT > tC && cF > fC && cS > sC; log(`  C beats T, F and S2: ${cBeat ? 'yes' : 'NO'}`);
for (const key of ['T', 'F', 'C']) { const v = V[key]; log(`VERDICT ${key} ${NAME[key]}: ${v && v.b1 && v.b2 && v.b3 && v.b4 && v.b5 && (key !== 'C' || cBeat) ? 'PASS' : 'FAIL'}`); }
// winner anatomy
log('\n=== winner anatomy (top 10% by 12-month forward return; 20% would be chance) ===');
for (const [H, topShare] of [[12, 0.10], [36, 0.05]]) { if (H === 36) { /* 36-month needs the 24+ horizon: use start months with a 36-month window */ } }
const anat = (H, share) => { const acc = Object.fromEntries(KEYS.map((k) => [k, []])), parts = {}; let nW = 0;
  for (const m of months) { const f = m.fwd[H] ?? null; if (!f) continue; const names = [...f].sort((a, b) => b[1] - a[1]), W = new Set(names.slice(0, Math.max(5, Math.floor(names.length * share))).map((x) => x[0])); nW += W.size;
    for (const key of KEYS) { const sc = m.scores[key], ranked = [...sc].filter(([s]) => f.has(s)).sort((a, b) => b[1] - a[1]), top = new Set(ranked.slice(0, Math.floor(ranked.length / 5)).map((x) => x[0])); if (ranked.length < 50) continue; const wIn = [...W].filter((s) => sc.has(s)); if (wIn.length) acc[key].push([wIn.filter((s) => top.has(s)).length / wIn.length, wIn.length]); }
    for (const [pm, nm] of [[m.tparts, 'T'], [m.fparts, 'F']]) for (const s of W) { const p = pm.get(s); if (!p) continue; for (const [k, v] of Object.entries(p)) (parts[nm + ':' + k] ??= []).push(v); } }
  return { acc, parts, nW }; };
const A12 = anat(12, 0.10);
log(`12-month winners (n ${A12.nW} winner-months): share of winners in the top quintile of each score at the start: ${KEYS.map((k) => `${k} ${pc(mean(A12.acc[k].map((x) => x[0])))}`).join(', ')}`);
log(`mean start percentile of winners on each part (50% = no information): ${Object.entries(A12.parts).map(([k, v]) => `${k} ${pc(mean(v))}`).join(', ')}`);
// 24-month horizon as the long information case (36 would need starts that end later than the data allows for most months)
const A24 = anat(24, 0.05);
log(`24-month winners (top 5%, n ${A24.nW}): share in the top quintile: ${KEYS.map((k) => `${k} ${pc(mean(A24.acc[k].map((x) => x[0])))}`).join(', ')}`);
log('\nwho the scores would have picked: the 10 largest 12-month winners from each January start (percentile at the start: T technical, F fundamental, C combined; blank = not scored)');
for (const m of months) { if (!m.D.endsWith('-01') && !m.D.slice(5, 7).startsWith('01')) continue; if (m.D.slice(5, 7) !== '01') continue; const f = m.fwd[12]; if (!f) continue; const rk = (key) => { const sc = [...m.scores[key]].sort((a, b) => b[1] - a[1]); const mp = new Map(sc.map(([s], i) => [s, 1 - i / sc.length])); return mp; }; const rT = rk('T'), rF = rk('F'), rC = rk('C');
  const top = [...f].sort((a, b) => b[1] - a[1]).slice(0, 10); log(`${m.D}: ` + top.map(([s, r]) => `${s} ${pc(r)} (T ${rT.has(s) ? Math.round(rT.get(s) * 100) : '-'}, F ${rF.has(s) ? Math.round(rF.get(s) * 100) : '-'}, C ${rC.has(s) ? Math.round(rC.get(s) * 100) : '-'})`).join('; ')); }
writeFileSync('docs/replay/SCORES-LONG-output.txt', out.join('\n') + '\n');
