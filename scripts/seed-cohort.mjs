// Compounder Seed forward cohort log (multibagger watchlist, rule SEED-1; docs/replay/SEED-PREREG.md). A LOG, not a paper book: no trades, no stop, no rebalancing (C-159 stops apply to books).
// create: freezes the cohort from the quality ranking the full-quality book already computes (bb-b3 / bb-us-b3 watch list) plus a price filter; track: monthly value, hit counts and a random-draw placebo.
// Usage: node --max-old-space-size=7000 scripts/seed-cohort.mjs <in|us> <create|track> [--id=seed-2026]
import { loadIndia, loadUS } from './lib/study-harness.mjs';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const MKT = process.argv[2], MODE = process.argv[3], ID = process.argv.find((a) => a.startsWith('--id='))?.slice(5) ?? 'seed-2026';
if (!['in', 'us'].includes(MKT) || !['create', 'track'].includes(MODE)) { console.error('usage: <in|us> <create|track>'); process.exit(1); }
const DIR = `data/${MKT === 'in' ? 'india' : 'us'}/seed`, FILE = `${DIR}/${ID}.json`, R = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d);
const H = MKT === 'in' ? loadIndia() : loadUS(), { dates, series } = H, t = dates.length - 1, D = dates[t];
const BOOK = MKT === 'in' ? 'data/india/books/bb-b3-fullquality/latest.json' : 'data/us/books/bb-us-b3-fullquality/latest.json', FUND = MKT === 'in' ? 'data/india/fundamentals/latest.json' : 'data/us/fundamentals/latest.json';
mkdirSync(DIR, { recursive: true });
if (MODE === 'create') {
  if (existsSync(FILE)) { console.error(FILE, 'exists: a cohort is frozen once created'); process.exit(1); }
  const watch = R(BOOK)?.watch ?? [], names = [];
  for (const w of watch) { const s = series.get(w.sym); if (!s || !(s.c[t] > 0)) continue; let hi = 0; for (let i = t - 251; i <= t; i++) if (s.c[i] > hi) hi = s.c[i]; const ratio = s.c[t] / hi; if (ratio >= 0.75) names.push({ sym: w.sym, rank: w.rank, score: w.score, ratio: +ratio.toFixed(3) }); if (names.length === 25) break; }
  const universe = Object.keys(R(FUND)?.rows ?? {}).filter((s) => series.get(s)?.c[t] > 0);
  writeFileSync(FILE, JSON.stringify({ id: ID, market: MKT, created: D, signalDate: D, rule: 'SEED-1', names, universe, bookAsOf: R(BOOK)?.asOf, history: [] }, null, 1));
  console.log(ID, MKT, 'created', D, names.length, 'names:', names.map((n) => n.sym).join(' '), '| universe', universe.length); process.exit(0);
}
const C = R(FILE); if (!C) { console.error('no cohort file', FILE); process.exit(1); }
const ent = dates.findIndex((d) => d > C.signalDate);
if (ent < 0 || ent > t) { console.log(ID, 'entry session not yet in the data'); writeFileSync(`${DIR}/latest.json`, JSON.stringify({ id: ID, market: MKT, asOf: D, state: 'waiting', names: C.names.length })); process.exit(0); }
const cost = MKT === 'in' ? 0.01 : 0.004;   // round trip charged once at entry; the exit cost is not charged until a cohort is closed
const ret = (sym) => { const c = series.get(sym)?.c; if (!c || !(c[ent] > 0)) return NaN; let j = t; while (j > ent && !(c[j] > 0)) j--; return c[j] / c[ent] - 1; };
const rs = C.names.map((n) => ({ sym: n.sym, r: ret(n.sym) })).filter((x) => Number.isFinite(x.r)), net = rs.map((x) => x.r - cost);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
let seed = 12345; const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const uni = C.universe.map(ret).filter(Number.isFinite), draws = []; for (let k = 0; k < 1000; k++) { let s = 0; for (let i = 0; i < 25; i++) s += uni[Math.floor(rnd() * uni.length)] - cost; draws.push(s / 25); }
draws.sort((a, b) => a - b); const m = mean(net), pctile = draws.filter((d) => d < m).length / draws.length;
const bench = H.idxRet(dates[ent], D), yrs = (Date.parse(D) - Date.parse(dates[ent])) / 365.25 / 864e5;
const snap = { d: D, n: rs.length, mean: +m.toFixed(4), median: +med(net).toFixed(4), best: +Math.max(...net).toFixed(3), worst: +Math.min(...net).toFixed(3), ge2x: rs.filter((x) => x.r >= 1).length, ge3x: rs.filter((x) => x.r >= 2).length, ge5x: rs.filter((x) => x.r >= 4).length, lose50: rs.filter((x) => x.r <= -0.5).length, bench: +bench.toFixed(4), placeboMedian: +med(draws).toFixed(4), placeboP5: +draws[50].toFixed(4), placeboP95: +draws[950].toFixed(4), cohortPercentile: +pctile.toFixed(3), years: +yrs.toFixed(2) };
const hist = C.history.filter((h) => h.d.slice(0, 7) !== D.slice(0, 7)); hist.push(snap); C.history = hist; C.entryDate = dates[ent]; writeFileSync(FILE, JSON.stringify(C, null, 1));
writeFileSync(`${DIR}/latest.json`, JSON.stringify({ id: ID, market: MKT, asOf: D, state: 'running', entryDate: dates[ent], horizon: '5 years, no rebalancing, entry at the first close after the signal date', ...snap, names: C.names.map((n) => ({ ...n, ret: +(ret(n.sym) ?? 0).toFixed(4) })) }, null, 1));
console.log(ID, MKT, snap);
