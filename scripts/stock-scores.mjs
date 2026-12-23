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
// Link to the tests: which signals with a passed registered test is each stock in tonight. P: 12-1 momentum in the top third of the pool (momentum sleeve and books, C-129 to C-149), CARMOM signal (C-293 pass),
// new-high leaders M3 or M4 as held by their paper books (C-257). Forward and unproven, shown apart: MOMPROFIT signal (C-292), low-volatility book (C-285, labelled exception).
const held = (id) => new Set(Object.keys(R(`data/india/books/${id}/state.json`, { pos: {} }).pos ?? {}));
const nh = new Set([...held('bc-hl-m3'), ...held('bc-hl-m4')]), lv = held('lv-c285-lowvol');
const rC = rank('C'), rT = rank('T'), rF = rank('F');
const out = rows.map((r) => ({ ...r, rankC: rC.get(r.sym) ?? null, rankT: rT.get(r.sym) ?? null, rankF: rF.get(r.sym) ?? null, inMomProfit: mp.has(r.sym), inCarMom: cm.has(r.sym), passed: [...(r.tech.mom != null && r.tech.mom >= 2 / 3 ? ['MOMENTUM'] : []), ...(cm.has(r.sym) ? ['CARMOM'] : []), ...(nh.has(r.sym) ? ['NEWHIGH'] : [])], forward: [...(mp.has(r.sym) ? ['MOMPROFIT'] : []), ...(lv.has(r.sym) ? ['LOWVOL'] : [])] })).sort((a, b) => (b.C ?? -1) - (a.C ?? -1) || (b.T ?? -1) - (a.T ?? -1) || (a.sym < b.sym ? -1 : 1));
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, spear = (a, b) => { const rk = (v) => { const o = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]); const r = new Array(v.length); let i = 0; while (i < o.length) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2; i = j + 1; } return r; }, x = rk(a), y = rk(b), mx = mean(x), my = mean(y); let n = 0, dx = 0, dy = 0; for (let i = 0; i < x.length; i++) { n += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; } return n / Math.sqrt(dx * dy); };
const withC = out.filter((r) => r.C != null), cnt = (r) => r.passed.length;
const alignment = { spearmanCvsPassedCount: Math.round(spear(withC.map((r) => r.C), withC.map(cnt)) * 1000) / 1000, spearmanTvsPassedCount: Math.round(spear(out.map((r) => r.T), out.map(cnt)) * 1000) / 1000, spearmanFvsPassedCount: Math.round(spear(withC.map((r) => r.F), withC.map(cnt)) * 1000) / 1000,
  meanCByPassedCount: Object.fromEntries([0, 1, 2, 3].map((k) => { const g = withC.filter((r) => cnt(r) === k); return [k, { n: g.length, meanC: g.length ? Math.round(mean(g.map((r) => r.C)) * 1000) / 1000 : null }]; })) };
const doc = { alignment, asOf: D, rule: 'SCORES (C-288): mean of percentile-ranked parts; C = mean of T and F', counts: { universe: el.length, scored: out.length, withT: out.filter((r) => r.T != null).length, withF: out.filter((r) => r.F != null).length, withC: out.filter((r) => r.C != null).length },
  record: 'Information only. C-288 (Jan 2021 to Oct 2026, monthly): top fifth minus bottom fifth +1.76% a month (t 3.8) for C, so the order is right; top fifth minus the universe after 1.3% costs +0.35% a month (t 1.3), which fails the bar. C-289 (3 to 24 month holds) fails too. Momentum alone does about as well.',
  rows: out };
mkdirSync('data/india/scores', { recursive: true });
writeFileSync('data/india/scores/latest.json', JSON.stringify(doc));
if (isMonthStart(dates, t)) writeFileSync(`data/india/scores/${D}.json`, JSON.stringify(doc));
console.log(`stock-scores ${D}: universe ${el.length}, scored ${out.length} (T ${doc.counts.withT}, F ${doc.counts.withF}, C ${doc.counts.withC}); in MOMPROFIT signal ${mp.size}, in CARMOM signal ${cm.size}`);
console.log('alignment with passed-test signals:', JSON.stringify(alignment));
console.log('top 15 by C:'); for (const r of out.slice(0, 15)) console.log(`  ${String(r.rankC).padStart(3)} ${r.sym.padEnd(12)} C ${r.C} T ${r.T} F ${r.F} ${r.industry ?? ''}${r.inMomProfit ? ' [MP]' : ''}${r.inCarMom ? ' [CM]' : ''}`);
console.log('bottom 5 by C:'); for (const r of out.filter((x) => x.C != null).slice(-5)) console.log(`  ${String(r.rankC).padStart(3)} ${r.sym.padEnd(12)} C ${r.C} T ${r.T} F ${r.F}`);
