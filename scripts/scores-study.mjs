// SCORES study (docs/replay/SCORES-PREREG.md, registered and committed before the run). One run. Technical and fundamental scores by quintile, India, monthly, 2021 to 2026.
// Data loading is the Batch A replay's (scripts/replay-batch-a.mjs), so the company figures are the same point-in-time table the books use.
// Usage: node --max-old-space-size=7000 scripts/scores-study.mjs
import { isMonthStart } from '../src/engine/first-wave.ts';
import { qualityRanked, pct } from '../src/engine/batch-a.ts';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const FROM = arg('from', '2021-01-01');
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
const pc = (x) => (Number.isFinite(x) ? (x * 100).toFixed(2) + '%' : 'n/a');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const tstat = (a) => (a.length > 2 ? mean(a) / (sd(a) / Math.sqrt(a.length)) : NaN);
const N = dates.length, COST = 0.013;
const starts = []; for (let t = 1; t < N; t++) if (dates[t] >= FROM && isMonthStart(dates, t)) starts.push(t);
const cl = (sym) => series.get(sym)?.c;
const ok = (v) => typeof v === 'number' && Number.isFinite(v);
const months = [];
for (let mi = 0; mi + 1 < starts.length; mi++) {
  const t = starts[mi], e = t + 1, x = starts[mi + 1] + 1; if (x > N - 1) break;
  const D = dates[t], hist = asOfHistories(days.slice(0, t + 1), t, res, allowed);
  const el = eligible(hist, t, BASE.skip).filter((p) => isCo(p.sym)).map((p) => ({ sym: p.sym, value: p.value }));
  const fund = {}; for (const n of el) { const f = featuresFor(n.sym, D, t); if (f) fund[n.sym] = f; }
  const q = new Map(qualityRanked({ el, fund, group: (s) => industry[s] ?? null }).map((r) => [r.sym, r.s]));
  // raw technical figures
  const T = new Map();
  for (const n of el) { const c = cl(n.sym); if (!c || !(c[t] > 0)) continue; let nvalid = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0) nvalid++; if (nvalid < 240) continue;
    let sma = 0, cnt = 0, hi = 0; for (let i = t - 199; i <= t; i++) if (c[i] > 0) { sma += c[i]; cnt++; } for (let i = t - 251; i <= t; i++) if (c[i] > hi) hi = c[i];
    let s1 = 0, s2 = 0, m = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0 && c[i - 1] > 0) { const r = c[i] / c[i - 1] - 1; s1 += r; s2 += r * r; m++; }
    const mu = s1 / m, vol = Math.sqrt(Math.max(1e-12, (s2 - m * mu * mu) / (m - 1)));
    T.set(n.sym, { trend: cnt >= 150 ? c[t] / (sma / cnt) - 1 : null, mom: c[t - 21] > 0 && c[t - 252] > 0 ? c[t - 21] / c[t - 252] - 1 : null, high: hi > 0 ? c[t] / hi : null, vol: -vol, r126: c[t - 126] > 0 ? c[t] / c[t - 126] - 1 : null }); }
  const byInd = new Map(); for (const [s, v] of T) { const g = industry[s]; if (g && ok(v.r126)) { const a = byInd.get(g) ?? []; a.push([s, v.r126]); byInd.set(g, a); } }
  for (const [s, v] of T) { const g = industry[s], peers = g ? (byInd.get(g) ?? []).filter(([p]) => p !== s) : []; v.ind = peers.length >= 5 ? mean(peers.map((p) => p[1])) : null; }
  // fundamental raw figures
  const F = new Map();
  for (const n of el) { const f = fund[n.sym]; if (!f) continue;
    F.set(n.sym, { qual: q.get(n.sym) ?? null, val: ok(f.earningsYield) && f.earningsYield > 0 && ok(f.ttm.pat) && f.ttm.pat > 0 ? f.earningsYield : null, rev: ok(f.growth.revenue) ? f.growth.revenue : null, pbt: ok(f.growth.pbtPre) ? f.growth.pbtPre : null, dil: ok(f.shares) && ok(f.sharesYearAgoRolled) && f.sharesYearAgoRolled > 0 && !f.sharesFlag ? -(f.shares / f.sharesYearAgoRolled - 1) : null }); }
  const score = (M, keys, minParts) => { const pools = Object.fromEntries(keys.map((k) => [k, [...M.values()].map((v) => v[k]).filter(ok)])); const res = new Map();
    for (const [s, v] of M) { const parts = keys.filter((k) => ok(v[k])).map((k) => pct(pools[k], v[k])); if (parts.length >= minParts) res.set(s, mean(parts)); } return res; };
  const tech = score(T, ['trend', 'mom', 'high', 'ind', 'vol'], 4), fundS = score(F, ['qual', 'val', 'rev', 'pbt', 'dil'], 3);
  const comb = new Map(); for (const [s, a] of tech) if (fundS.has(s)) comb.set(s, (a + fundS.get(s)) / 2);
  const s1 = score(T, ['high'], 1), s2 = score(T, ['mom'], 1);
  // forward returns
  const fwd = new Map(); for (const n of el) { const c = cl(n.sym); if (!c || !(c[e] > 0)) continue; let xx = x; while (xx > e && !(c[xx] > 0)) xx--; if (xx === e) continue; fwd.set(n.sym, c[xx] / c[e] - 1); }
  months.push({ D, t, n: el.length, scores: { T: tech, F: fundS, C: comb, S1: s1, S2: s2 }, fwd, tech, fundS });
}
log(`SCORES | India | monthly signals ${months.length} (${months[0].D} to ${months.at(-1).D}) | eligible per month ${Math.round(mean(months.map((m) => m.n)))}`);
const QN = 5, RES = {};
for (const key of ['T', 'F', 'C', 'S1', 'S2']) {
  const rows = []; let prevQ5 = new Set();
  for (const m of months) { const sc = [...m.scores[key]].filter(([s]) => m.fwd.has(s)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), n = sc.length; if (n < 50) continue;
    const g = Array.from({ length: QN }, () => []); sc.forEach(([s], i) => g[Math.min(QN - 1, Math.floor((i * QN) / n))].push(s)); const r = (a) => mean(a.map((s) => m.fwd.get(s))), ew = mean(sc.map(([s]) => m.fwd.get(s)));
    const q5 = new Set(g[0]), fresh = prevQ5.size ? [...q5].filter((s) => !prevQ5.has(s)).length / q5.size : 1; prevQ5 = q5;
    rows.push({ D: m.D, n, ew, q: g.map(r).reverse(), q5: r(g[0]), q1: r(g[QN - 1]), fresh, net: r(g[0]) - ew - fresh * COST, gross: r(g[0]) - ew, q5set: q5 }); }
  RES[key] = rows;
}
const NAME = { T: 'technical', F: 'fundamental', C: 'combined', S1: '52-week-high alone', S2: 'momentum alone' };
const verdict = {};
for (const key of ['T', 'F', 'C', 'S1', 'S2']) { const r = RES[key]; const net = r.map((x) => x.net), spread = r.map((x) => x.q5 - x.q1), qm = [0, 1, 2, 3, 4].map((i) => mean(r.map((x) => x.q[i])));
  const steps = [0, 1, 2, 3].filter((i) => qm[i + 1] > qm[i]).length, h1 = r.filter((x) => x.D < '2024-01-01').map((x) => x.net), h2 = r.filter((x) => x.D >= '2024-01-01').map((x) => x.net), sorted = [...net].sort((a, b) => b - a), ex2 = (net.reduce((s, v) => s + v, 0) - sorted[0] - sorted[1]) / (net.length - 2);
  log(`\n${key} ${NAME[key]}: months ${r.length}, scored names per month ${Math.round(mean(r.map((x) => x.n)))}`);
  log(`  quintile mean monthly returns Q1..Q5 (Q1 lowest score): ${qm.map(pc).join('  ')} | universe EW ${pc(mean(r.map((x) => x.ew)))}`);
  log(`  Q5 minus EW: gross ${pc(mean(r.map((x) => x.gross)))}, net of cost ${pc(mean(net))} (t ${tstat(net).toFixed(2)}) | Q5 minus Q1 ${pc(mean(spread))} (t ${tstat(spread).toFixed(2)}) | Q5 turnover ${pc(mean(r.map((x) => x.fresh)))} a month | months Q5 beats EW ${pc(r.filter((x) => x.gross > 0).length / r.length)}`);
  log(`  halves net excess: before 2024 ${pc(mean(h1))} (n ${h1.length}), from 2024 ${pc(mean(h2))} (n ${h2.length}) | ex best 2 months ${pc(ex2)} | annualised net excess about ${pc(mean(net) * 12)}`);
  verdict[key] = { b1: mean(net) > 0 && tstat(net) > 2, b2: mean(spread) > 0 && tstat(spread) > 2, b3: steps >= 3, b4: mean(h1) > 0 && mean(h2) > 0, b5: ex2 > 0, mean: mean(net) }; }
// correlation and overlap of T and F
const cors = [], ovl = []; for (const m of months) { const common = [...m.tech.keys()].filter((s) => m.fundS.has(s)); if (common.length < 50) continue; const rk = (f) => { const o = [...common].sort((a, b) => f(a) - f(b)); const mp = new Map(o.map((s, i) => [s, i])); return mp; }; const a = rk((s) => m.tech.get(s)), b = rk((s) => m.fundS.get(s)); const n = common.length; let d2 = 0; for (const s of common) d2 += (a.get(s) - b.get(s)) ** 2; cors.push(1 - (6 * d2) / (n * (n * n - 1)));
  const top = (mm) => new Set([...common].sort((x, y) => mm.get(y) - mm.get(x)).slice(0, Math.floor(common.length / 5))); const ta = top(m.tech), tb = top(m.fundS); ovl.push([...ta].filter((s) => tb.has(s)).length / ta.size); }
log(`\ntechnical vs fundamental score: mean monthly Spearman ${mean(cors).toFixed(2)}; top-quintile overlap ${pc(mean(ovl))} (chance 20%)`);
log('\nBAR (1 net excess t>2, 2 Q5-Q1 t>2, 3 monotone 3 of 4, 4 both halves, 5 ex best 2)');
for (const key of ['T', 'F', 'C']) { const v = verdict[key]; log(`  ${key} ${NAME[key]}: ${[v.b1, v.b2, v.b3, v.b4, v.b5].map((b, i) => `${i + 1}:${b ? 'yes' : 'NO'}`).join(' ')}`); }
const cBeat = verdict.C.mean > verdict.T.mean && verdict.C.mean > verdict.F.mean && verdict.C.mean > verdict.S1.mean;
log(`  C beats T, F and the 52-week-high alone on net excess: ${cBeat ? 'yes' : 'NO'} (C ${pc(verdict.C.mean)}, T ${pc(verdict.T.mean)}, F ${pc(verdict.F.mean)}, S1 ${pc(verdict.S1.mean)}, S2 ${pc(verdict.S2.mean)})`);
for (const key of ['T', 'F', 'C']) { const v = verdict[key]; const pass = v.b1 && v.b2 && v.b3 && v.b4 && v.b5 && (key !== 'C' || cBeat); log(`VERDICT ${key} ${NAME[key]}: ${pass ? 'PASS' : 'FAIL'}`); }
log('\ninformation: benchmarks S1 and S2 are not part of the family; their bar rows: ' + ['S1', 'S2'].map((k) => `${k} ${[verdict[k].b1, verdict[k].b2, verdict[k].b3, verdict[k].b4, verdict[k].b5].map((b, i) => `${i + 1}:${b ? 'yes' : 'NO'}`).join(' ')}`).join(' | '));
writeFileSync('docs/replay/SCORES-output.txt', out.join('\n') + '\n');
