// EARNMOM study (docs/replay/EARNMOM-PREREG.md, registered and committed before the run). One run. Needs --pre.
// Data loading is the Batch A replay's (scripts/replay-batch-a.mjs), so the company figures are the same point-in-time table the books use.
// Usage: node --max-old-space-size=7000 scripts/scores-long-study.mjs --pre
import { isMonthStart } from '../src/engine/first-wave.ts';
import { qualityRanked, pct } from '../src/engine/batch-a.ts';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const FROM = arg('from', '2018-07-01');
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
// ---------------------------------------------------------------- EARNMOM study
const out = [], log = (s) => { console.log(s); out.push(s); };
const pc = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const tstat = (a) => (a.length > 2 ? mean(a) / (sd(a) / Math.sqrt(a.length)) : NaN);
const N = dates.length, COST = 0.013, HS = [3, 6, 12], PH = 6, KEYS = ['MOM', 'MOMC', 'CAR', 'CARMOM', 'QUAL', 'MOMQ', 'QMOM'], SPLIT = '2022-07-01';
const starts = []; for (let t = 1; t < N; t++) if (dates[t] >= FROM && isMonthStart(dates, t)) starts.push(t);
const cl = (sym) => series.get(sym)?.c;
const ok = (v) => typeof v === 'number' && Number.isFinite(v);
// equal-weight mean daily return of all stored stocks, per session (cached)
const ewC = new Map(), ewR = (k) => { if (ewC.has(k)) return ewC.get(k); let s = 0, n = 0; for (const [, v] of series) { const c = v.c; if (c[k] > 0 && c[k - 1] > 0) { const r = c[k] / c[k - 1] - 1; if (Math.abs(r) < 0.5) { s += r; n++; } } } const x = n > 50 ? s / n : 0; ewC.set(k, x); return x; };
const annOf = (e) => { const st = storeOf(e); if (!st) return null; if (!st.ann) st.ann = [...new Set(st.facts.filter((f) => !f.revision).map((f) => f.asOf.slice(0, 10)))].sort(); return st.ann; };
const lastLE = (arr, x) => { let lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= x) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
const firstGE = (arr, x) => { let lo = 0, hi = arr.length - 1, r = arr.length; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] >= x) { r = m; hi = m - 1; } else lo = m + 1; } return r; };
const car3 = (sym, D, t) => { const e = entityOf(sym, D); if (!e) return null; const ann = annOf(e); if (!ann || !ann.length) return null; const i = lastLE(ann, D); if (i < 0) return null; const idx = firstGE(dates, ann[i]);
  if (idx < 3 || idx + 1 > t || t - (idx + 1) > 63) return null; const c = cl(sym); if (!c) return null; let s = 0; for (let k = idx - 1; k <= idx + 1; k++) { if (!(c[k] > 0) || !(c[k - 1] > 0)) return null; s += c[k] / c[k - 1] - 1 - ewR(k); } return s; };
const months = [];
for (let mi = 0; mi < starts.length; mi++) {
  const t = starts[mi], e = t + 1; if (mi + 3 >= starts.length) break;
  const D = dates[t], hist = asOfHistories(days.slice(0, t + 1), t, res, allowed);
  const el = eligible(hist, t, BASE.skip).filter((p) => isCo(p.sym)).map((p) => ({ sym: p.sym, value: p.value }));
  const fund = {}; if (D >= '2019-09-01') for (const n of el) { const f = featuresFor(n.sym, D, t); if (f) fund[n.sym] = f; }
  const q = D >= '2019-09-01' ? new Map(qualityRanked({ el, fund, group: (s) => industry[s] ?? null }).map((r) => [r.sym, r.s])) : new Map();
  const mom = new Map(), car = new Map();
  for (const n of el) { const c = cl(n.sym); if (!c || !(c[t] > 0) || t < 260) continue; let nvalid = 0; for (let i = t - 251; i <= t; i++) if (c[i] > 0) nvalid++; if (nvalid < 240) continue;
    if (c[t - 21] > 0 && c[t - 252] > 0) mom.set(n.sym, c[t - 21] / c[t - 252] - 1); }
  for (const s of mom.keys()) { const x = car3(s, D, t); if (ok(x)) car.set(s, x); }
  const top = (pool, key, f, th = 2 / 3) => { const xs = pool.map((s) => f(s)); return new Set(pool.filter((s, i) => pct(xs, xs[i]) >= th)); };
  const momPool = [...mom.keys()], carPool = momPool.filter((s) => car.has(s)), qPool = momPool.filter((s) => ok(q.get(s)));
  const sets = {}, pools = { MOM: momPool.length, MOMC: carPool.length, CAR: carPool.length, CARMOM: carPool.length, QUAL: qPool.length, MOMQ: qPool.length, QMOM: qPool.length };
  sets.MOM = top(momPool, 'm', (s) => mom.get(s)); 
  if (carPool.length >= 50) { const a = top(carPool, 'm', (s) => mom.get(s)), b = top(carPool, 'c', (s) => car.get(s)); sets.MOMC = a; sets.CAR = b; sets.CARMOM = new Set([...a].filter((s) => b.has(s))); }
  if (qPool.length >= 50) { const a = top(qPool, 'm', (s) => mom.get(s)), b = top(qPool, 'q', (s) => q.get(s)); sets.MOMQ = a; sets.QUAL = b; sets.QMOM = new Set([...a].filter((s) => b.has(s))); }
  const fwd = {}; for (const H of HS) { const x = starts[mi + H] === undefined ? null : starts[mi + H] + 1; if (x === null || x > N - 1) continue; const m = new Map();
    for (const n of el) { const c = cl(n.sym); if (!c || !(c[e] > 0)) continue; let xx = x; while (xx > e && !(c[xx] > 0)) xx--; if (xx === e) continue; m.set(n.sym, c[xx] / c[e] - 1); } fwd[H] = m; }
  months.push({ D, mi, year: D.slice(0, 4), sets, pools, fwd, carMean: car.size ? mean([...car.values()]) : null, carTop: sets.CAR ? mean([...sets.CAR].map((s) => car.get(s))) : null });
}
log(`EARNMOM | India | start months ${months.length} (${months[0].D} to ${months.at(-1).D}) | CAR available from ${months.find((m) => m.sets.CAR)?.D}, quality from ${months.find((m) => m.sets.QUAL)?.D}`);
const RR = {};
for (const H of HS) for (const key of KEYS) { const rows = [];
  for (const m of months) { const f = m.fwd[H], S = m.sets[key]; if (!f || !S || m.pools[key] < 50) continue; const b = [...S].filter((s) => f.has(s)); if (b.length < 5) continue; const all = [...f.values()], ew = mean(all), r = mean(b.map((s) => f.get(s)));
    rows.push({ D: m.D, year: m.year, n: b.length, pool: m.pools[key], ew, ret: r, net: r - ew - COST, gross: r - ew }); }
  RR[`${key}${H}`] = rows; }
const byYear = (rows, f) => { const m = new Map(); for (const r of rows) { const a = m.get(r.year) ?? []; a.push(f(r)); m.set(r.year, a); } return [...m].map(([y, a]) => [y, mean(a)]); };
const V = {};
for (const H of HS) { log(`\n=== hold ${H} months${H === PH ? ' (PRIMARY)' : ' (information)'} ===`);
  for (const key of KEYS) { const rows = RR[`${key}${H}`]; if (!rows.length) { log(`${key}: no data`); continue; } const yn = byYear(rows, (r) => r.net), yv = yn.map((x) => x[1]), pos = yv.filter((v) => v > 0).length / yv.length;
    const h1 = rows.filter((r) => r.D < SPLIT).map((r) => r.net), h2 = rows.filter((r) => r.D >= SPLIT).map((r) => r.net), best = Math.max(...yv), exBest = (yv.reduce((a, b) => a + b, 0) - best) / (yv.length - 1);
    log(`${key}: months ${rows.length}, years ${yn.length}, basket ${Math.round(mean(rows.map((r) => r.n)))} of pool ${Math.round(mean(rows.map((r) => r.pool)))} | gross ${pc(mean(rows.map((r) => r.gross)))} net ${pc(mean(rows.map((r) => r.net)))} (year t ${tstat(yv).toFixed(2)}, years positive ${pc(pos)}) | halves ${pc(mean(h1))} / ${pc(mean(h2))} | ex best year ${pc(exBest)}`);
    if (H === PH) { log(`    net excess by start year: ${yn.map(([y, v]) => `${y} ${pc(v)}`).join(', ')}`); V[key] = { b1: mean(rows.map((r) => r.net)) > 0 && pos >= 2 / 3 && tstat(yv) > 1.65, b2: h1.length > 0 && h2.length > 0 && mean(h1) > 0 && mean(h2) > 0, b3: exBest > 0 }; } } }
const diffs = (a, b) => { const A = new Map(RR[b].map((r) => [r.D, r])), rows = RR[a].filter((r) => A.has(r.D)).map((r) => ({ year: r.year, d: r.net - A.get(r.D).net })); const yn = byYear(rows, (r) => r.d); return { mean: mean(rows.map((r) => r.d)), posYears: yn.filter(([, v]) => v > 0).length / yn.length, n: rows.length }; };
log('\nNESTED on the same start months (6-month hold): combination minus control, net');
const nest = { CARMOM: ['CAR', 'MOMC'], QMOM: ['QUAL', 'MOMQ'] }, N4 = {};
for (const [k, cs] of Object.entries(nest)) { const ds = cs.map((c) => diffs(`${k}${PH}`, `${c}${PH}`)); N4[k] = ds.every((d) => d.mean > 0 && d.posYears > 0.5); log(`  ${k}: ${cs.map((c, i) => `vs ${c} ${pc(ds[i].mean)} (years positive ${pc(ds[i].posYears)}, months ${ds[i].n})`).join('; ')} -> ${N4[k] ? 'yes' : 'NO'}`); }
log('\nBAR at 6 months (1 mean>0, 2/3 of years positive, year t>1.65; 2 both halves; 3 ex best year; 4 beats both nested controls)');
const verdict = {};
for (const key of ['CAR', 'CARMOM', 'QMOM']) { const v = V[key]; if (!v) { log(`  ${key}: no data`); continue; } const b = [v.b1, v.b2, v.b3, key === 'CAR' ? true : N4[key]]; verdict[key] = b.every(Boolean); log(`  ${key}: ${b.map((x, i) => `${i + 1}:${x ? 'yes' : 'NO'}`).join(' ')}${key === 'CAR' ? ' (4 n/a)' : ''} -> ${verdict[key] ? 'PASS' : 'FAIL'}`); }
log(`\nVERDICT: ${Object.entries(verdict).filter(([, p]) => p).map(([k]) => k).join(', ') || 'FAIL for all three'}`);
log(`\nmean market-adjusted 3-day reaction: pool ${pc(mean(months.map((m) => m.carMean).filter(ok)))}, CAR top third ${pc(mean(months.map((m) => m.carTop).filter(ok)))}`);
writeFileSync('docs/replay/EARNMOM-output.txt', out.join('\n') + '\n');
