// US trend-layer paper book (rule C-169, US version; C-275). Paper only: no orders. Rules fixed in docs/replay/TREND-LAYER-PREREG.md (replay C-273: US passed, India failed).
// At each month-end close an asset is UP if its close is above the mean of its last 10 month-end closes (this month-end included). Each of the four assets has a 1/4 slot: UP holds the asset,
// DOWN holds cash. Trades fill at the next session's close; 0.10% of traded value; cash earns the 3-month Treasury yield (FRED DGS3MO). Prices are Tiingo adjusted closes (dividends reinvested).
// Comparator (C-176): the equal-weight hold of the same four assets, rebalanced monthly on the same dates, same cost. Judged on drawdown with the return cost stated; the owner decides at a monthly read.
// The book is replayed from its start date on every run (deterministic, no hidden state), then written to data/us/books/tl-us-trend/{state,latest}.json. Usage: node scripts/paper-trend-us.mjs [--asof=YYYY-MM-DD]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ID = 'tl-us-trend', ASSETS = ['SPY', 'EFA', 'IEF', 'GLD'], START_SIGNAL = process.env.TL_START || '2026-11-30', COST = 0.001, N = 10;
const R = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d);
const px = {}; for (const a of ASSETS) { const f = `data/us/hist-tr/${a}.json.gz`; if (!existsSync(f)) { console.error('missing', f); process.exit(1); } px[a] = Object.fromEntries(JSON.parse(gunzipSync(readFileSync(f))).bars.map((b) => [b[0], b[2]])); }
const spyB = Object.fromEntries(JSON.parse(gunzipSync(readFileSync('data/us/hist-bench/SPY.json.gz'))).bars.map((b) => [b[0], b[1]]));
const cr = { ...(R('data/us/hist-bench/_DGS3MO.json')?.series ?? {}), ...(R('data/us/cash-rate.json')?.series ?? {}) }, crd = Object.keys(cr).sort();
const ASOF = arg('asof');
const dates = Object.keys(px.SPY).filter((d) => ASSETS.every((a) => px[a][d] > 0) && (!ASOF || d <= ASOF)).sort(), T = dates.length - 1, D = dates[T];
const cashRate = (d) => { let lo = 0, hi = crd.length - 1, a = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (crd[m] <= d) { a = m; lo = m + 1; } else hi = m - 1; } return a >= 0 ? cr[crd[a]] / 100 : 0.04; };
const monthEnds = []; const nextWeekday = (d) => { const x = new Date(Date.parse(d) + 864e5); while ([0, 6].includes(x.getUTCDay())) x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
for (let t = 0; t <= T; t++) if (t === T ? dates[t].slice(0, 7) !== nextWeekday(dates[t]).slice(0, 7) : dates[t].slice(0, 7) !== dates[t + 1].slice(0, 7)) monthEnds.push(t);   // the last stored day counts as a month-end if the next weekday is in a new month
const meSet = new Set(monthEnds), meIdx = new Map(monthEnds.map((t, i) => [t, i]));
const isUp = (a, t) => { const m = meIdx.get(t); if (m == null || m < N - 1) return null; let s = 0; for (let q = m - N + 1; q <= m; q++) s += px[a][dates[monthEnds[q]]]; return px[a][dates[t]] > s / N; };
const t0 = dates.indexOf(START_SIGNAL);
const out = { id: ID, rule: 'C-169', name: 'Multi-asset trend layer (US): SPY, EFA, IEF, GLD', market: 'US', asOf: D, startAfter: START_SIGNAL };
const outDir = `${process.env.BOOKS_DIR || 'data/us/books'}/${ID}`; mkdirSync(outDir, { recursive: true });
if (t0 < 0 || t0 >= T) {
  Object.assign(out, { state: 'waiting', started: null, value: 100, held: 0, cashShare: 1, positions: [], pending: null, lines: [], lineKeys: ['book', 'spy', 'comparator'], watch: [], scoreKind: 'drawdown', scorecard: null, comparator: { id: 'hold', name: 'Equal-weight hold of the same four' } });
  if (!process.argv.includes('--dry')) { writeFileSync(`${outDir}/latest.json`, JSON.stringify(out)); writeFileSync(`${outDir}/state.json`, JSON.stringify({ asOf: D, state: 'waiting' })); }
  console.log(ID, 'waiting for', START_SIGNAL); process.exit(0);
}
// ---- replay both arms from the start signal
function arm(getW) {
  let units = Object.fromEntries(ASSETS.map((a) => [a, 0])), cash = 100, pend = getW(t0), turn = 0, trades = 0; const val = [], hist = []; let started = null;
  for (let t = t0 + 1; t <= T; t++) {
    cash *= 1 + cashRate(dates[t]) / 252;
    if (pend) {
      const v = cash + ASSETS.reduce((s, a) => s + units[a] * px[a][dates[t]], 0); let tr = 0;
      for (const a of ASSETS) { const tgt = v * pend.w[a], cur = units[a] * px[a][dates[t]]; tr += Math.abs(tgt - cur); units[a] = tgt / px[a][dates[t]]; }
      cash = v - ASSETS.reduce((s, a) => s + units[a] * px[a][dates[t]], 0) - tr * COST; if (tr > 1e-9) trades++; turn += tr / v; hist.push({ signal: pend.signal, filled: dates[t], w: pend.w }); started = started ?? dates[t]; pend = null;
    }
    if (meSet.has(t)) pend = getW(t);
    val.push({ d: dates[t], v: cash + ASSETS.reduce((s, a) => s + units[a] * px[a][dates[t]], 0), t });
  }
  return { units, cash, pend, val, hist, turn, started, trades };
}
const trend = arm((t) => ({ signal: dates[t], w: Object.fromEntries(ASSETS.map((a) => [a, isUp(a, t) ? 0.25 : 0])) }));
const hold = arm((t) => ({ signal: dates[t], w: Object.fromEntries(ASSETS.map((a) => [a, 0.25])) }));
// ---- month-end lines rebased to 100 at the start signal's month-end
const lineAt = (arr, d) => { let x = null; for (const p of arr) if (p.d <= d) x = p.v; return x ?? 100; };
const months = [...new Set(dates.slice(t0).map((d) => d.slice(0, 7)))], lines = [];
for (const m of months) { const last = dates.filter((d) => d.slice(0, 7) === m).at(-1); lines.push({ m, book: +lineAt(trend.val, last).toFixed(4), spy: +((spyB[last] ?? px.SPY[last]) / (spyB[START_SIGNAL] ?? px.SPY[START_SIGNAL]) * 100).toFixed(4), comparator: +lineAt(hold.val, last).toFixed(4) }); }
const dd = (val) => { let hi = 100, m = 0; for (const p of val) { hi = Math.max(hi, p.v); m = Math.min(m, p.v / hi - 1); } return m; };
const value = trend.val.at(-1).v, tv = ASSETS.reduce((s, a) => s + trend.units[a] * px[a][D], 0);
const status = ASSETS.map((a) => { const m = meIdx.size; const lastMe = monthEnds.at(-1); let s = 0, c = 0; for (let q = monthEnds.length - N; q < monthEnds.length; q++) if (q >= 0) { s += px[a][dates[monthEnds[q]]]; c++; } return { sym: a, close: +px[a][D].toFixed(2), avg10: c === N ? +(s / N).toFixed(2) : null, up: isUp(a, lastMe) }; });
Object.assign(out, {
  state: 'running', started: trend.started, value: +value.toFixed(4), valueSens: null, held: ASSETS.filter((a) => trend.units[a] > 1e-9).length, cashShare: +(trend.cash / value).toFixed(4),
  positions: ASSETS.filter((a) => trend.units[a] > 1e-9).map((a) => ({ sym: a, weight: +((trend.units[a] * px[a][D]) / value).toFixed(4), value: +(trend.units[a] * px[a][D]).toFixed(4) })),
  pending: trend.pend ? { signal: trend.pend.signal, fillAt: 'next session close', weights: trend.pend.w } : null, closedTrades: 0, stopOuts: 0, skippedWide: 0, cashSource: 'FRED DGS3MO',
  watch: status, scoreKind: 'drawdown', nextEntry: null, comparator: { id: 'hold', name: 'Equal-weight hold of the same four (monthly rebalance)' }, hurdleMonthly: 0, scorecard: null,
  lines, lineKeys: ['book', 'spy', 'comparator'], monthEnds: monthEnds.length, drawdown: +dd(trend.val).toFixed(4), comparatorDrawdown: +dd(hold.val).toFixed(4), returnVsComparator: +(value / hold.val.at(-1).v - 1).toFixed(4),
  turnoverSinceStart: +trend.turn.toFixed(3), orders: trend.hist.slice(-6),
  perTradeNote: 'A four-slot asset-allocation book, not a stock book: it has no per-trade kill line. It is judged on drawdown against the equal-weight hold of the same four, with the return cost stated; the owner decides at a monthly read (C-176, C-177). The replay behind it (C-273) passed in the US and failed in India.',
  costNote: 'Costs are 0.10% of traded value on each change (ETF market cost; your own brokerage and currency conversion are not included). Prices are Tiingo adjusted closes with dividends reinvested; cash earns the 3-month Treasury yield.',
});
if (!process.argv.includes('--dry')) { writeFileSync(`${outDir}/latest.json`, JSON.stringify(out)); writeFileSync(`${outDir}/state.json`, JSON.stringify({ asOf: D, started: trend.started, value, units: trend.units, cash: trend.cash, pending: trend.pend })); }
console.log(`${ID} ${D}: value ${value.toFixed(3)} (hold ${hold.val.at(-1).v.toFixed(3)}), held ${out.held}/4, pending ${trend.pend ? JSON.stringify(trend.pend.w) : 'none'}; up: ${status.map((s) => s.sym + (s.up === null ? '?' : s.up ? '+' : '-')).join(' ')}`);
