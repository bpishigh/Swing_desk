// COMBO-2 study (docs/replay/COMBO-2-PREREG.md, registered and committed before the run). One run. Same scores as scores-study.mjs; horizons 3, 6, 12, 24 months; starts from 2012 (needs --pre).
// Data loading is the Batch A replay's (scripts/replay-batch-a.mjs), so the company figures are the same point-in-time table the books use.
// Usage: node --max-old-space-size=7000 scripts/scores-long-study.mjs --pre
import { isMonthStart } from '../src/engine/first-wave.ts';
import { qualityRanked, pct } from '../src/engine/batch-a.ts';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const FROM = arg('from', '2019-05-01');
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
  const r = rawRow(sym, t); const fe = computeFeatures(view, r, (splitsOf.get(sym) ?? []).filter((s) => s.date <= D)); if (fe) { const q = view.quarters, q0 = q[0], q4 = q[4], ya = q0 ? `${Number(q0.period.slice(0, 4)) - 1}${q0.period.slice(4)}` : null; const qy = { rev: null, pbt: null };
    if (q0 && q4 && q0.basis === q4.basis && q4.period.slice(0, 7) === ya.slice(0, 7) && !q.slice(0, 5).some((x) => x.basisBreak)) { const g2 = (a, b) => (typeof a === 'number' && typeof b === 'number' && b > 0 ? a / b - 1 : null); if (fe.ttm.revenue != null) qy.rev = g2(q0.values.revenue, q4.values.revenue); const pb = (x) => (typeof x.extra?.q?.pbtPre === 'number' ? x.extra.q.pbtPre : x.values.pbt); qy.pbt = g2(pb(q0), pb(q4)); } fe.qy = qy; } return fe; };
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
const N = dates.length, COST = 0.013, HS = [12], KEYS = ['T', 'F', 'C', 'S1', 'S2'], QN = 5;
const starts = []; for (let t = 1; t < N; t++) if (dates[t] >= FROM && isMonthStart(dates, t)) starts.push(t);
const cl = (sym) => series.get(sym)?.c;
const ok = (v) => typeof v === 'number' && Number.isFinite(v);
const months = [];
for (let mi = 0; mi < starts.length; mi++) {
  const t = starts[mi], e = t + 1; if (mi + 3 >= starts.length) break;   // at least a 3-month horizon must exist
  const D = dates[t], hist = asOfHistories(days.slice(0, t + 1), t, res, allowed);
  const el = eligible(hist, t, BASE.skip).filter((p) => isCo(p.sym)).map((p) => ({ sym: p.sym, value: p.value }));
  const fund = {}; if (D >= '2019-05-01') for (const n of el) { const f = featuresFor(n.sym, D, t); if (f) fund[n.sym] = f; }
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
  const LF = new Map(); for (const n of el) { const f = fund[n.sym]; if (!f) continue; LF.set(n.sym, { val: ok(f.earningsYield) && f.earningsYield > 0 && ok(f.ttm.pat) && f.ttm.pat > 0 ? f.earningsYield : null, qrev: ok(f.qy?.rev) ? f.qy.rev : null, qpbt: ok(f.qy?.pbt) ? f.qy.pbt : null }); }
  months.push({ LF, D, mi, year: D.slice(0, 4), scores: { T: tech, F: fundS, C: comb, S1: s1, S2: s2 }, tparts, fparts, fwd });
}
// ---------------------------------------------------------------- COMBO-WINNERS analysis
const TR = ['trend', 'mom', 'high', 'ind', 'vol'].map((k) => 'T:' + k).concat(['val', 'qrev', 'qpbt'].map((k) => 'F:' + k)); const NT = TR.length;
const ON = 0.67, MINN = 300, KEEP = 5, MINLIFT = 1.5;
// per month: list of stock rows {sym, ret, on: bitmask}, only stocks scored on all ten parts, 12m return known
const M = []; const COV = [];
for (const m of months) { if (m.D < '2019-06-01' || m.D > '2025-09-30') continue; const pools = {}; for (const k of ['val', 'qrev', 'qpbt']) pools[k] = [...m.LF.values()].map((v) => v[k]).filter(ok); const f = m.fwd[12]; if (!f) continue; const rows = [];
  for (const [s, r] of f) { const tp = m.tparts.get(s), lf = m.LF.get(s); if (!tp || !lf || Object.keys(tp).length < 5) continue; const fp = {}; let nf = 0; for (const k of ['val', 'qrev', 'qpbt']) if (ok(lf[k])) { fp[k] = pct(pools[k], lf[k]); nf++; } if (nf < 2) continue; let mask = 0, ok10 = true;
    TR.forEach((k, i) => { const v = k.startsWith('T:') ? tp[k.slice(2)] : fp[k.slice(2)]; if (!ok(v)) { if (k.startsWith("T:")) ok10 = false; } else if (v >= ON) mask |= 1 << i; }); if (ok10) rows.push({ s, r, mask }); }
  COV.push(`${m.D} fwd ${f.size} T&F ${[...f.keys()].filter((s) => m.tparts.get(s) && m.fparts.get(s)).length} all10 ${rows.length}`); if (rows.length < 60) continue; const srt = [...rows].sort((a, b) => b.r - a.r), nW = Math.max(5, Math.floor(rows.length * 0.10)); srt.forEach((x, i) => { x.w = i < nW; });
  for (const x of rows) x.d = x.r >= 1.0;
  M.push({ D: m.D, year: m.D.slice(0, 4), rows, ew: mean(rows.map((x) => x.r)) }); }
log(`COMBO-2 | India | start months ${M.length} (${M[0].D} to ${M.at(-1).D}) | stocks scored per month: ${Math.round(mean(M.map((x) => x.rows.length)))}`);

const DISC = M.filter((m) => m.D <= '2021-06-30'), D1 = M.filter((m) => m.D <= '2020-02-29'), D2 = M.filter((m) => m.D >= '2020-03-01' && m.D <= '2021-06-30'), VAL = M.filter((m) => m.D >= '2022-07-01'), DROP = M.length - DISC.length - VAL.length;
log(`discovery months ${DISC.length} (${DISC[0].D} to ${DISC.at(-1).D}), validation months ${VAL.length} (${VAL[0].D} to ${VAL.at(-1).D}), dropped by embargo ${DROP}`);
const rules = []; for (let a = 0; a < NT; a++) { rules.push([a]); for (let b = a + 1; b < NT; b++) { rules.push([a, b]); for (let c = b + 1; c < NT; c++) rules.push([a, b, c]); } }
const maskOf = (r) => r.reduce((x, i) => x | (1 << i), 0), rname = (r) => r.map((i) => TR[i]).join(' + ');
const stat = (months, rule, key = 'w') => { const mk = maskOf(rule); let n = 0, w = 0, all = 0, allW = 0; const per = {};
  for (const m of months) for (const x of m.rows) { all++; if (x[key]) allW++; if ((x.mask & mk) === mk) { n++; if (x[key]) w++; } }
  return { n, hit: n ? w / n : NaN, base: allW / all, lift: n ? (w / n) / (allW / all) : NaN }; };
const liftByYear = (months, rule) => { const o = {}; for (const y of [...new Set(months.map((m) => m.year))]) o[y] = stat(months.filter((m) => m.year === y), rule).lift; return o; };
const basket = (months, rule) => { const mk = maskOf(rule), ex = []; const byY = {};
  for (const m of months) { const b = m.rows.filter((x) => (x.mask & mk) === mk); if (b.length < 5) continue; const e = mean(b.map((x) => x.r)) - m.ew - COST; ex.push(e); (byY[m.year] ??= []).push(e); }
  return { mean: mean(ex), months: ex.length, years: Object.fromEntries(Object.entries(byY).map(([y, a]) => [y, mean(a)])) }; };
// discovery table
const dtab = rules.map((r) => ({ r, ...stat(DISC, r) })).filter((x) => x.n >= MINN).sort((a, b) => b.lift - a.lift || b.n - a.n);
log(`\nrules with at least ${MINN} fired stock-months in discovery: ${dtab.length} of ${rules.length}`);
const kept = dtab.filter((x) => x.lift >= MINLIFT).slice(0, KEEP);
log(`kept (top ${KEEP} by discovery lift, lift >= ${MINLIFT}): ${kept.length}`);
const verdicts = [];
for (const k of kept) { const v = stat(VAL, k.r), vy = liftByYear(VAL, k.r), bk = basket(VAL, k.r), dk = basket(DISC, k.r);
  const singles = k.r.map((i) => stat(VAL, [i]).lift), bestSingle = Math.max(...singles);
  const y3 = Object.values(vy).filter((x) => x > 1).length, yn = Object.values(vy).length, by3 = Object.values(bk.years).filter((x) => x > 0).length;
  const c1 = v.n >= MINN && v.lift >= 1.3, c2 = y3 >= 3, c3 = bk.mean > 0 && by3 >= 3, c4 = k.r.length > 1 && v.lift >= bestSingle + 0.1, s1 = stat(D1, k.r), s2 = stat(D2, k.r), c5 = s1.n >= 100 && s2.n >= 100 && s1.lift > 1 && s2.lift > 1, pass = c1 && c2 && c3 && c4 && c5;
  verdicts.push(pass);
  log(`\nRULE ${rname(k.r)}\n  discovery: fired ${k.n}, hit ${pc(k.hit)} vs base ${pc(k.base)}, lift ${k.lift.toFixed(2)}, basket net excess ${pc(dk.mean)}\n  validation: fired ${v.n}, hit ${pc(v.hit)} vs base ${pc(v.base)}, lift ${v.lift.toFixed(2)} | by start year ${Object.entries(vy).map(([y, x]) => `${y} ${x.toFixed(2)}`).join(', ')}\n  validation basket net excess ${pc(bk.mean)} (${bk.months} months) by year ${Object.entries(bk.years).map(([y, x]) => `${y} ${pc(x)}`).join(', ')}\n  best single trait inside it, validation lift ${bestSingle.toFixed(2)}\n  bar: 1 lift>=1.3 ${c1 ? 'yes' : 'NO'}, 2 lift>1 in >=3 of ${yn} years ${c2 ? 'yes' : 'NO'}, 3 basket>0 and >=3 years ${c3 ? 'yes' : 'NO'}, 4 beats own best single by 0.1 ${c4 ? 'yes' : 'NO'}, 5 lift>1 in D1 (${s1.lift.toFixed(2)}, n ${s1.n}) and D2 (${s2.lift.toFixed(2)}, n ${s2.n}) ${c5 ? 'yes' : 'NO'} -> ${pass ? 'PASS' : 'FAIL'}`); }
log(`\nVERDICT: ${verdicts.some(Boolean) ? 'PASS for ' + kept.filter((_, i) => verdicts[i]).map((k) => rname(k.r)).join('; ') : 'FAIL, no kept rule passes the bar'}`);
// reported, no bar
log('\n=== winners\' common traits (share of winners with the trait ON / share of all stocks with it ON), by period ===');
for (const [nm, ms] of [['discovery', DISC], ['validation', VAL]]) { const o = TR.map((k, i) => { let w = 0, wo = 0, a = 0, ao = 0; for (const m of ms) for (const x of m.rows) { a++; if (x.mask & (1 << i)) ao++; if (x.w) { w++; if (x.mask & (1 << i)) wo++; } } return `${k} ${pc(wo / w)}/${pc(ao / a)}`; }); log(`${nm}: ${o.join('; ')}`); }
log('\n=== ten best pairs in discovery next to validation lift (information) ===');
const pairs = dtab.filter((x) => x.r.length === 2).slice(0, 10); for (const p of pairs) log(`${rname(p.r)}: discovery lift ${p.lift.toFixed(2)} (n ${p.n}), validation lift ${stat(VAL, p.r).lift.toFixed(2)} (n ${stat(VAL, p.r).n})`);
log('\n=== ten best rules in discovery next to validation lift, all sizes (information) ===');
for (const p of dtab.slice(0, 10)) log(`${rname(p.r)}: discovery lift ${p.lift.toFixed(2)} (n ${p.n}), validation lift ${stat(VAL, p.r).lift.toFixed(2)} (n ${stat(VAL, p.r).n})`);
log('\n=== swapped split, information only: rules ranked on validation, lift on discovery ===');
const vtab = rules.map((r) => ({ r, ...stat(VAL, r) })).filter((x) => x.n >= MINN).sort((a, b) => b.lift - a.lift).slice(0, 5); for (const p of vtab) log(`${rname(p.r)}: validation lift ${p.lift.toFixed(2)} (n ${p.n}), discovery lift ${stat(DISC, p.r).lift.toFixed(2)} (n ${stat(DISC, p.r).n})`);
log('\n=== 100%-rise outcome (information): same kept rules ===');
for (const k of kept) { const a = stat(DISC, k.r, 'd'), b = stat(VAL, k.r, 'd'); log(`${rname(k.r)}: discovery lift ${a.lift.toFixed(2)} (base ${pc(a.base)}), validation lift ${b.lift.toFixed(2)} (base ${pc(b.base)})`); }
log('\n=== the ten largest winners of each start year (first month), traits ON ===');
for (const m of M) { if (!m.D.slice(5, 7).startsWith('01') && m.D.slice(5, 7) !== '01') continue; const top = [...m.rows].sort((a, b) => b.r - a.r).slice(0, 10); log(`${m.D}: ` + top.map((x) => `${x.s} ${pc(x.r)} [${TR.filter((_, i) => x.mask & (1 << i)).map((k) => k.slice(2)).join(',') || 'none'}]`).join('; ')); }
writeFileSync('docs/replay/COMBO-2-output.txt', out.join('\n') + '\n');
