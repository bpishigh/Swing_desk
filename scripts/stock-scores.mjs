// Consolidated stock score, India (information only; rule = docs/replay/SCORES-PREREG.md, C-288). Writes data/india/scores/latest.json and, on the first session of each month, a dated copy for a point-in-time log.
// Reads the stored prices and tonight's company figures (data/india/fundamentals/latest.json). Does nothing if the figures are not from tonight. Usage: node --max-old-space-size=6000 scripts/stock-scores.mjs [--asof=YYYY-MM-DD]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildHistories } from '../src/ingest/us-scan.ts';
import { resolveHistory, toDays, asOfHistories } from '../src/backtest/india-asof.ts';
import { eligible, BASE } from '../src/backtest/ind-base.ts';
import { isMonthStart } from '../src/engine/first-wave.ts';
import { stockScores } from '../src/engine/stock-score.ts';
import { momProfitFired } from '../src/engine/mom-profit.ts';
import { carMomFired } from '../src/engine/car-mom.ts';
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), ASOF = arg('asof');
const R = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d);
const bhav = [];
for (const f of readdirSync('data/india/bhav-hist').filter((x) => x.endsWith('.json.gz')).sort()) bhav.push(JSON.parse(gunzipSync(readFileSync('data/india/bhav-hist/' + f))));
for (const f of readdirSync('data/india/bhav').filter((x) => /^\d{4}-\d\d-\d\d\.json$/.test(x)).sort()) bhav.push(R('data/india/bhav/' + f));
bhav.sort((a, b) => (a.date < b.date ? -1 : 1));
const uniq = bhav.filter((d, i) => i === 0 || d.date !== bhav[i - 1].date), sel = ASOF ? uniq.filter((d) => d.date <= ASOF) : uniq;
const actions = [...R('data/india/corp-actions-history.json', []), ...R('data/india/corp-actions.json', [])];
const ov = { ...R('data/india/corp-action-overrides-hist.json', {}), ...R('data/india/corp-action-overrides.json', {}) };
const res = resolveHistory(sel, actions, ov), days = toDays(sel), dates = days.map((d) => d.date), t = days.length - 1, D = dates[t];
const industry = R('data/india/segments.json', {}).industry ?? {}, names = R('data/names.json', { india: {} }).india ?? {}, allowed = new Set(Object.keys(industry));
for (const d of days) for (const r of d.rows) allowed.add(r[0]);
const asOf = asOfHistories(days, t, res, allowed), series = buildHistories(days, res.splits, allowed).series, isCo = (s) => s in industry || s in names;
BASE.universe = 500; const el = eligible(asOf, t, BASE.skip).filter((p) => isCo(p.sym)).map((p) => ({ sym: p.sym, value: p.value }));
const ff = R('data/india/fundamentals/latest.json');
if (!ff || ff.asOf !== D) { console.log(`stock-scores: company figures are not from ${D} (${ff?.asOf ?? 'none'}); nothing written`); process.exit(0); }
const group = (s) => industry[s] ?? null, fund = ff.rows;
const rows = stockScores({ el, series, t, fund, group });
const dummy = { pos: {}, started: true }, ctx = { el, series, t, dates, held: new Set(), fund, st: dummy };
const mp = new Set(momProfitFired(ctx).map((r) => r.sym)), cm = new Set(carMomFired(ctx).map((r) => r.sym));
const rank = (key) => { const o = rows.filter((r) => r[key] != null).sort((a, b) => b[key] - a[key] || (a.sym < b.sym ? -1 : 1)); return new Map(o.map((r, i) => [r.sym, i + 1])); };
const rC = rank('C'), rT = rank('T'), rF = rank('F');
const out = rows.map((r) => ({ ...r, rankC: rC.get(r.sym) ?? null, rankT: rT.get(r.sym) ?? null, rankF: rF.get(r.sym) ?? null, inMomProfit: mp.has(r.sym), inCarMom: cm.has(r.sym) })).sort((a, b) => (b.C ?? -1) - (a.C ?? -1) || (b.T ?? -1) - (a.T ?? -1) || (a.sym < b.sym ? -1 : 1));
const doc = { asOf: D, rule: 'SCORES (C-288): mean of percentile-ranked parts; C = mean of T and F', counts: { universe: el.length, scored: out.length, withT: out.filter((r) => r.T != null).length, withF: out.filter((r) => r.F != null).length, withC: out.filter((r) => r.C != null).length },
  record: 'Information only. C-288 (Jan 2021 to Oct 2026, monthly): top fifth minus bottom fifth +1.76% a month (t 3.8) for C, so the order is right; top fifth minus the universe after 1.3% costs +0.35% a month (t 1.3), which fails the bar. C-289 (3 to 24 month holds) fails too. Momentum alone does about as well.',
  rows: out };
mkdirSync('data/india/scores', { recursive: true });
writeFileSync('data/india/scores/latest.json', JSON.stringify(doc));
if (isMonthStart(dates, t)) writeFileSync(`data/india/scores/${D}.json`, JSON.stringify(doc));
console.log(`stock-scores ${D}: universe ${el.length}, scored ${out.length} (T ${doc.counts.withT}, F ${doc.counts.withF}, C ${doc.counts.withC}); in MOMPROFIT signal ${mp.size}, in CARMOM signal ${cm.size}`);
console.log('top 15 by C:'); for (const r of out.slice(0, 15)) console.log(`  ${String(r.rankC).padStart(3)} ${r.sym.padEnd(12)} C ${r.C} T ${r.T} F ${r.F} ${r.industry ?? ''}${r.inMomProfit ? ' [MP]' : ''}${r.inCarMom ? ' [CM]' : ''}`);
console.log('bottom 5 by C:'); for (const r of out.filter((x) => x.C != null).slice(-5)) console.log(`  ${String(r.rankC).padStart(3)} ${r.sym.padEnd(12)} C ${r.C} T ${r.T} F ${r.F}`);
