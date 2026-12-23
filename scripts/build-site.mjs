// Assembles the dashboard's one data file (site/data/dashboard.json) from the Repo Desk's stored data. No network. Run after any data change.
// Regime and sector ranking use the same engine as the nightly alerts and the app rules.
import './build-pm-site.mjs';
import { loadCalendarFiles } from '../src/engine/calendar-files.ts';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { makeCalendar } from '../src/engine/calendar.ts';
import { regimeFrom } from '../src/engine/regime.ts';
import { rankSectors } from '../src/engine/sectors.ts';
import { targetSession } from '../src/ingest/nightly-plan.ts';
import { usTarget } from '../src/ingest/us-plan.ts';

const read = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d);
const calJson = loadCalendarFiles();
const cals = {
  india: makeCalendar([...calJson.india.holidays, ...(calJson.india.priorHolidays || [])]),
  us: makeCalendar(calJson.us.holidays),
};
const now = Date.now();
const expected = { india: targetSession(now, cals.india).target, us: usTarget(now, cals.us).target };

function market(m) {
  const files = readdirSync(`data/${m}/tracker`).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(-130);
  const breadth = read(`data/${m}/breadth.json`, {});
  const rows = files.map((f) => { const date = f.slice(0, 10); return { ...read(`data/${m}/tracker/${f}`), date, ...(breadth[date] ? { breadth: breadth[date].pct } : {}) }; });
  const opts = { cal: cals[m] };
  const timeline = [];
  for (let i = Math.max(0, rows.length - 40); i < rows.length; i++) {
    const r = regimeFrom(rows.slice(0, i + 1), opts);
    if (r && !r.incomplete) timeline.push({ date: rows[i].date, regime: r.name });
  }
  const last = regimeFrom(rows, opts);
  const regime = last && !last.incomplete ? {
    name: last.name, notes: last.notes, breadth: Number.isFinite(last.breadth) ? last.breadth : null, breadthDate: last.breadthDate || null,
    distribution: last.analysis.active.map((d) => ({ date: d.date, chg: Math.round(d.chg * 100) / 100 })),
    followThrough: last.analysis.status, trendLevels: { a: last.la, b: last.lb }, risingA: last.risingA, risingB: last.risingB,
  } : null;
  const feed = read(`data/${m}/feed/latest.json`, {});
  const mode = regime?.name === 'red' ? 'red' : 'normal';
  const inputs = Object.entries(feed.sectors || {}).map(([name, s]) => ({ name, m1: s.r1m, m3: s.r3m, above50: s.close > s.sma50, above200: s.close > s.sma200 }));
  const ranked = rankSectors(inputs, feed.bench?.r3m, mode);
  const sectors = Object.entries(feed.sectors || {}).map(([name, s]) => ({ name, close: s.close, r1m: s.r1m, r3m: s.r3m, sma50: s.sma50, sma200: s.sma200, ...ranked.find((x) => x.name === name) && { pass: ranked.find((x) => x.name === name).pass, rank: ranked.find((x) => x.name === name).rank, score: ranked.find((x) => x.name === name).score } }));
  return {
    date: rows.at(-1)?.date ?? null, expected: expected[m], feedDate: feed.date ?? null, fetchedAt: feed.fetchedAt ?? null,
    index: rows.slice(-260).map((r) => ({ date: r.date, close: r.close, sma50: r.sma50, sma200: r.sma200, volume: r.volume, vix: r.vix })),
    latest: rows.at(-1) ? { ...rows.at(-1) } : null, regime, timeline, benchmarkR3m: feed.bench?.r3m ?? null, benchmarkR1m: feed.bench?.r1m ?? null,
    sectors, mode, breadthSeries: Object.entries(breadth).sort().slice(-30).map(([date, v]) => ({ date, pct: v.pct, n: v.n })), flags: feed.flags || [],
  };
}
const india = market('india'), us = market('us');

// India whole-market store: summary only (the store itself is large)
const st = read('data/india/stocks/latest.json', {});
india.stocks = st.date ? { date: st.date, count: st.count, with200: Object.values(st.stocks || {}).filter((s) => s.sma200 !== undefined && s.sma200 !== null).length, corporate: { unresolved: (st.corporateActions?.unresolved || []).length, adjusted: (st.corporateActions?.resolved || []).length } } : null;

// US weekly screen
const sc = read('data/us/screen/latest.json', null);
us.screen = sc ? { date: sc.date, feedDate: sc.feedDate, fetchedAt: sc.fetchedAt, sectors: sc.sectors, flags: sc.flags, stocks: sc.stocks } : null;

// Health
const lr = (p) => read(p, null);
const jobs = [
  ['India index', 'data/india/last-run.json'], ['India stocks', 'data/india/last-run-stocks.json'], ['US daily', 'data/us/last-run.json'], ['US screen', 'data/us/screen/last-run.json'],
].map(([name, p]) => { const r = lr(p); return r ? { name, ts: r.ts, date: r.date ?? null, status: r.status, flags: (r.flags || []).slice(0, 6) } : { name, ts: null, date: null, status: 'never run', flags: [] }; });
const health = { jobs, usage: read('data/ops/usage.json', null), orchestrator: { india: read('data/india/orchestrator.json', {}), us: read('data/us/orchestrator.json', {}) },
  regimeState: { india: read('data/india/regime.json', null), us: read('data/us/regime.json', null) } };

// Data store coverage: what the repo holds beyond the nightly tracker (back-fill, NSE history, rules)
const dayFiles = (d, re) => (existsSync(d) ? readdirSync(d).filter((f) => re.test(f)).sort() : []);
const span = (fs) => ({ days: fs.length, first: fs[0]?.slice(0, 10) ?? null, last: fs.at(-1)?.slice(0, 10) ?? null });
const dirKb = (d) => (existsSync(d) ? Math.round(readdirSync(d).reduce((a, f) => a + statSync(`${d}/${f}`).size, 0) / 1024) : 0);
const ca = read('data/india/corp-actions-history.json', []);
const caDates = ca.map((r) => r.exDate).filter(Boolean).sort();
const amfi = read('data/rules/amfi-schemes.json', null), gm = read('data/us/grouped-meta.json', {});
const store = {
  usGrouped: { ...span(dayFiles('data/us/grouped', /^\d{4}-\d\d-\d\d\.csv\.gz$/)), mb: Math.round(dirKb('data/us/grouped') / 1024), holidays: (gm.noData || []).length, refused: (gm.refused || []).length, splits: Object.keys(read('data/us/splits.json', {})).length },
  indiaBhav: { ...span(dayFiles('data/india/bhav', /^\d{4}-\d\d-\d\d\.json$/)), mb: Math.round(dirKb('data/india/bhav') / 1024) },
  indiaActions: { rows: ca.length, first: caDates[0] ?? null, last: caDates.at(-1) ?? null },
  amfi: amfi ? { schemes: amfi.rows.length, asOf: amfi.asOf } : null,
  rules: ['charges', 'tax', 'dividend', 'demergers', 'ipos', 'fund-overrides'].map((n) => { const j = read(`data/rules/${n}.json`, {}); return { name: n, records: Array.isArray(j.records) ? j.records.length : null, estimates: Array.isArray(j.records) ? j.records.filter((r) => r.estimate).length : null }; }),
};
// US whole-market scan (US-SCAN-1) and the paper book (PAPER-1): both are rules-testing data, nothing personal.
let EARN = {}, LR = {}, MOM = new Set();
const cand = (c) => ({ earn: EARN[c.sym] ?? null, lr: LR[c.sym] ?? null, mom: MOM.has(c.sym), sym: c.sym, group: c.group, gb: c.gb?.pct ?? null, path: c.path, rsPct: c.rsPct, close: c.close, composite: c.composite, tags: c.tags, why: c.why ?? [], setup: c.setup ? { id: c.setup.id, trigger: c.setup.trigger, stop: c.setup.stop, stopWidthPct: c.setup.stopWidthPct, roomR: c.setup.roomR } : null });
const pp = (p) => ({ id: p.id, stream: p.stream, sym: p.sym, gb: p.gb ?? null, setup: p.setup, regime: p.regime, signalDate: p.signalDate, status: p.status, trigger: p.trigger, stop: p.stop, entry: p.entry ?? null, entryDate: p.entryDate ?? null, last: p.last ?? null, risk: p.riskPerShare ?? null, left: p.left ?? null, pnlR: p.pnlR ?? null, exitDate: p.exitDate ?? null, exitReason: p.exitReason ?? null, resultR: p.resultR ?? null, tags: p.tags });
const scanOf = (dir) => { const r = read(`${dir}/scan/latest.json`, null); const e = read(`${dir}/scan/earnings.json`, null); EARN = e && e.asOf === r?.asOf ? e.dates : {}; const l = read(`${dir}/scan/last-reaction.json`, null); LR = l && l.asOf === r?.asOf ? l.rows : {}; const mf = r ? read(`${dir}/momentum/${r.asOf.slice(0, 7)}.json`, null) : null; MOM = new Set(mf?.names ?? []); return r ? { version: r.version, source: r.source ?? null, asOf: r.asOf, light: r.light, funnel: r.funnel, qualifiedTotal: r.qualifiedTotal, notes: r.notes, ready: (r.ready || []).map(cand), watch: (r.watch || []).map(cand), topGroups: (r.groups || []).slice(0, 8) } : null; };
// Next results date for a symbol (C-148): India's whole-market calendar, else the scan's per-name dates; only dates that are still ahead.
const resultsOf = (dir, asOf) => { const cal = read(`${dir}/scan/results-calendar.json`, null)?.dates ?? {}, ed = read(`${dir}/scan/earnings.json`, null)?.dates ?? {}; return (sym) => { const d = cal[sym] ?? ed[sym]?.date ?? null; return d && d >= asOf ? d : null; }; };
const paperOf = (dir) => { const sum = read(`${dir}/paper/latest.json`, null), book = read(`${dir}/paper/book.json`, null), resOf = resultsOf(dir, sum?.asOf ?? ''); return sum ? { ...sum, skipped: (book?.skipped || []).slice(-10).reverse(), live: (book?.ledger || []).filter((p) => p.status !== 'closed').map((p) => ({ ...pp(p), res: resOf(p.sym) })), recent: (book?.ledger || []).filter((p) => p.status === 'closed').slice(-25).reverse().map(pp) } : null; };
// whole-market scans (US-SCAN-1, IND-SCAN-1) and their paper books: rules-testing data, nothing personal.
const scan = scanOf('data/us'), paper = paperOf('data/us'), scanIndia = scanOf('data/india'), paperIndia = paperOf('data/india');
// Company names for hover text: only the symbols the dashboard shows. Sector ETF codes come from the sector labels.
const nm = read('data/names.json', { india: {}, us: {} }), names = {};
const addN = (mk, syms) => { for (const s of syms) { const n = nm[mk]?.[s]; if (n && !names[s]) names[s] = n; } };
for (const [mk, sc, pp] of [['us', scan, paper], ['india', scanIndia, paperIndia]]) addN(mk, [...(sc?.ready || []), ...(sc?.watch || []), ...(pp?.live || []), ...(pp?.recent || [])].map((x) => x.sym));
addN('us', (us.screen?.stocks || []).map((x) => x.sym));
for (const s of us.sectors || []) { const m = /^(.*) \(([A-Z]+)\)$/.exec(s.name); if (m) names[m[2]] = m[1] + ' sector ETF'; }
// Shortlist chart data written by the nightly scans (data/{us,india}/scan/charts.json), served beside the dashboard.
for (const [mk, dir] of [['us', 'data/us/scan'], ['india', 'data/india/scan']]) { const f = `${dir}/charts.json`; if (existsSync(f)) { const txt = readFileSync(f, 'utf8'); const o = `site/data/charts-${mk}.json`; if (!existsSync(o) || readFileSync(o, 'utf8') !== txt) writeFileSync(o, txt); } }
// Stock price history for the Strategies page charts (written by the nightly momentum jobs).
for (const mk of ['us', 'india']) { const f = `data/${mk}/momentum-sleeve/stock-hist.json`; if (existsSync(f)) { const txt = readFileSync(f, 'utf8'); const o = `site/data/stock-hist-${mk}.json`; if (!existsSync(o) || readFileSync(o, 'utf8') !== txt) writeFileSync(o, txt); } }
// Fund scores (FUND-1): a separate small file, written only when the weekly job has produced scores.
const fs = read('data/funds/scores.json', null);
if (fs) { const o = { asOf: fs.asOf, prevMonth: fs.prevMonth ?? null, version: fs.version, source: fs.source, funds: fs.funds.map((x) => ({ n: x.name, i: x.isin || undefined, c: x.cat, r1: x.r1, r3: x.r3, r5: x.r5, k: x.consistency, s: x.score, rk: x.rank, p: x.peers, b: x.band, rp: x.replace ? 1 : 0, d: x.d3 ?? null, dg: x.d3g ?? null, t: x.ter ?? null, g: x.g, note: x.note, dd: x.dd ?? undefined, vol: x.vol ?? undefined, ra: x.ra ?? undefined, wd: x.wd ?? undefined, fl: x.flag ?? undefined, pb: x.pb ?? undefined })) }; const txt = JSON.stringify(o) + '\n'; if (!existsSync('site/data/funds.json') || readFileSync('site/data/funds.json', 'utf8') !== txt) writeFileSync('site/data/funds.json', txt); }
// Strategy tabs (settings/strategies.json) and the momentum sleeve's nightly file (data/india/momentum-sleeve/latest.json): rules-testing data, nothing personal.
const strategies = read('settings/strategies.json', { strategies: [] }).strategies.map(({ id, name, market, status, rule, view, startAfter, readAtMonths, stops, comparisonOnly }) => ({ id, name, market, status, rule, view, startAfter, readAtMonths, stops, comparisonOnly }));
const momentum = read('data/india/momentum-sleeve/latest.json', null), momentumUs = read('data/us/momentum-sleeve/latest.json', null);
for (const [z, dir] of [[momentum, 'data/india'], [momentumUs, 'data/us']]) if (z?.rows) { const resOf = resultsOf(dir, z.asOf ?? ''); for (const r of z.rows) if (r.weightNow > 0) r.res = resOf(r.sym); }   // next results date on each momentum holding (display only)
const slim = (z) => (z ? { asOf: z.asOf, state: z.state, sinceFill: z.sinceFill, valueIndex: z.valueIndex, stopRule: z.stopRule ?? null, stops: z.stops ?? [], stopQueue: z.stopQueue ?? [], heldCount: z.heldCount } : null);   // stop twin (C-147): only what the page shows
const stopTwins = (d) => ['-stop5', '-stop8', '-stop'].map((x) => slim(read(`${d}/momentum-sleeve${x}/latest.json`, null))).filter(Boolean);   // 5%, 8%, 25% (C-149)
const momentumStops = stopTwins('data/india'), momentumUsStops = stopTwins('data/us');
const momentumMonthly = slim(read('data/india/momentum-sleeve-monthly/latest.json', null)), momentumUsMonthly = slim(read('data/us/momentum-sleeve-monthly/latest.json', null));   // C-151
const bookSum = read('data/india/books/summary.json', null);   // first-wave paper books (C-161, C-163, C-164, C-166): rules-testing data, nothing personal
const slimBook = (z) => (z ? { ...z, daily: undefined, monthly: undefined, recentClosed: (z.recentClosed || []).slice(-10), scorecard: z.scorecard ? { ...z.scorecard, pairs: undefined } : null } : null);
const bookSumUs = read('data/us/books/summary.json', null);   // US versions (C-179): same cards, market column
const bookRows = [...(bookSum?.books ?? []).map((b) => ({ ...b, market: 'India' })), ...(bookSumUs?.books ?? [])];
const books = bookRows.length ? { asOf: bookSum?.asOf ?? bookSumUs?.asOf, asOfUs: bookSumUs?.asOf ?? null, rows: bookRows, overlap: read('data/india/books/overlap.json', null), by: Object.fromEntries([...(bookSum?.books ?? []).map((b) => [b.id, slimBook(read(`data/india/books/${b.id}/latest.json`, null))]), ...(bookSumUs?.books ?? []).map((b) => [b.id, slimBook(read(`data/us/books/${b.id}/latest.json`, null))])]) } : null;
const evidence = read('settings/evidence.json', null);   // what the registered tests found for each rule behind the Ready list: information only
const ss = read('data/india/scores/latest.json', null);   // one score per stock (SCORES rule, C-288): information only
const stockScores = ss ? { asOf: ss.asOf, counts: ss.counts, record: ss.record, rows: ss.rows.map((r) => [r.sym, r.industry, r.C, r.T, r.F, r.rankC, r.passed, r.forward]), alignment: ss.alignment } : null;
const out = { generatedAt: new Date(now).toISOString(), expected, india, us, health, store, scan, paper, scanIndia, paperIndia, names, strategies, momentum, momentumUs, momentumStops, momentumUsStops, momentumMonthly, momentumUsMonthly, books, stockScores, evidence };
mkdirSync('site/data', { recursive: true });
// Keep the old file when only the build time changed, so the tick does not commit every half hour.
const prev = read('site/data/dashboard.json', null);
const same = prev && JSON.stringify({ ...prev, generatedAt: 0 }) === JSON.stringify({ ...out, generatedAt: 0 });
if (!same) writeFileSync('site/data/dashboard.json', JSON.stringify(out) + '\n');

// Reference documents shown on the Docs tab. Public-safe set only: the Portfolio Manager design and the save-setup note carry household detail and stay out.
import { stripPrivate } from './strip-private.mjs';
const DOCS = [
  ['howto', 'How to use the Repo Desk', 'Start here', 'docs/HOW_TO_USE.md'],
  ['status', 'Status: confident, not confident, what is left', 'Status', 'docs/STATUS.md'],
  ['rules', 'Engine Rules', 'Rules', 'docs/ENGINE_RULES.md'], ['arch', 'Code and Architecture', 'Rules', 'docs/ARCHITECTURE.md'], ['screener', 'Screener brief', 'Rules', 'docs/SCREENER_BRIEF.md'],
  ['prereg-ind', 'C-54 India baseline (pre-registration)', 'Pre-registrations', 'docs/replay/IND-BASE-1-PREREG.md'],
  ['prereg-paper', 'C-53 paper book (pre-registration)', 'Pre-registrations', 'docs/replay/US-PAPER-BOOK-PREREG.md'],
  ['prereg-scan2', 'C-52 US-SCAN-2 (pre-registration)', 'Pre-registrations', 'docs/replay/US-SCAN-2-PREREG.md'],
  ['prereg-scan1', 'C-51 US-SCAN-1 replay (pre-registration)', 'Pre-registrations', 'docs/replay/US-SCAN-REPLAY-PREREG.md'],
  ['res-ind1', 'C-54 India baseline result, 17 Oct 2026', 'Results', 'docs/replay/IND-BASE-1-RESULT-2026-10-17.md'],
  ['res-scan2', 'C-52 result, 16 Oct 2026', 'Results', 'docs/replay/US-SCAN-2-RESULT-2026-10-16.md'],
  ['res-scan1', 'C-51 result, 16 Oct 2026', 'Results', 'docs/replay/US-SCAN-REPLAY-RESULT-2026-10-16.md'],
  ['res-b1015c', 'India exit test, 15 Oct (adjusted, dividends)', 'Results', 'docs/replay/BASELINE-2026-10-15-adjusted-div.md'],
  ['res-b1015', 'India exit test, 15 Oct (C-50)', 'Results', 'docs/replay/BASELINE-2026-10-15-c50.md'],
];
const docs = DOCS.filter(([, , , f]) => existsSync(f)).map(([id, title, group, f]) => ({ id, title, group, file: f, md: stripPrivate(readFileSync(f, 'utf8')) }));
const prevDocs = read('site/data/docs.json', null);
if (!prevDocs || JSON.stringify(prevDocs.docs) !== JSON.stringify(docs)) writeFileSync('site/data/docs.json', JSON.stringify({ generatedAt: new Date(now).toISOString(), docs }) + '\n');
console.log(`site/data/dashboard.json ${Math.round(JSON.stringify(out).length / 1024)} KB; India ${india.date} (${india.regime?.name}), US ${us.date} (${us.regime?.name})`);
