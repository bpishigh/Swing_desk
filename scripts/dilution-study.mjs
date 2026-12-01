// DILUTION study (docs/replay/DILUTION-PREREG.md, registered before the run). One run. Usage: node --max-old-space-size=7000 scripts/dilution-study.mjs [in|us]
import { loadIndia, loadUS } from './lib/study-harness.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const MKT = process.argv[2] ?? 'in';
const H = MKT === 'in' ? loadIndia() : loadUS(), { dates, series, syms, N } = H;
const med = (a) => { const x = a.filter(Number.isFinite).sort((p, q) => p - q); return x.length ? x[x.length >> 1] : NaN; }, mean = (a) => { const x = a.filter(Number.isFinite); return x.length ? x.reduce((p, q) => p + q, 0) / x.length : NaN; };
const f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const dayMs = 864e5, addYear = (p) => new Date(Date.parse(p) - 365 * dayMs).toISOString().slice(0, 10);
// ---------- share-capital series per symbol ----------
let capOf;   // (sym, D) -> { g } | null
if (MKT === 'in') {
  const ents = JSON.parse(readFileSync('data/india/entities.json', 'utf8')).entities, bySym = new Map();
  for (const e of ents) for (const u of e.symbols) { const a = bySym.get(u.symbol) || []; a.push([u, e]); bySym.set(u.symbol, a); }
  const entityAt = (sym, D) => { const a = bySym.get(sym); if (!a) return null; return (a.find(([u]) => (u.from == null || u.from <= D) && (u.to == null || u.to >= D)) || a[a.length - 1])[1]; };
  const splitsOf = new Map(); for (const [sym, date] of H.splits) { const a = splitsOf.get(sym) || []; a.push(date); splitsOf.set(sym, a); }
  const cache = new Map(), filings = (e) => { if (cache.has(e.id)) return cache.get(e.id); const p = `data/india/filings/${e.id}.json.gz`; let f = null; if (existsSync(p)) f = JSON.parse(gunzipSync(readFileSync(p))).results.filter((y) => y.asOf && y.original !== false && y.extra?.q?.paidUp > 0).map((y) => ({ period: y.period, basis: y.basis, asOf: y.asOf.slice(0, 10), cap: y.extra.q.paidUp })); cache.set(e.id, f); return f; };
  capOf = (sym, D) => {
    const e = entityAt(sym, D); if (!e) return null; const rs = filings(e); if (!rs?.length) return null;
    const by = new Map(); for (const r of rs) { if (r.asOf > D) continue; const c = by.get(r.period); if (!c || (r.basis === 'consolidated' && c.basis !== 'consolidated') || (r.basis === c.basis && r.asOf < c.asOf)) by.set(r.period, r); }
    const per = [...by.keys()].sort(); if (!per.length) return null; const q0 = per.at(-1); if ((Date.parse(D) - Date.parse(q0)) / dayMs > 150) return null;
    const target = addYear(q0), q1 = per.find((p) => Math.abs(Date.parse(p) - Date.parse(target)) <= 20 * dayMs); if (!q1) return null;
    const bonus = (splitsOf.get(sym) || []).some((d) => d > new Date(Date.parse(D) - 456 * dayMs).toISOString().slice(0, 10) && d <= D); if (bonus) return { skip: 'split' };
    return { g: by.get(q0).cap / by.get(q1).cap - 1 };
  };
} else {
  const cache = new Map(), filings = (sym) => { if (cache.has(sym)) return cache.get(sym); const p = `data/us/facts/${sym}.json.gz`; let f = null; if (existsSync(p)) f = JSON.parse(gunzipSync(readFileSync(p))).results.filter((y) => y.asOf && (y.revision ?? 0) === 0 && y.extra?.q?.paidUp > 0).map((y) => ({ period: y.period, asOf: y.asOf.slice(0, 10), cap: y.extra.q.paidUp })); cache.set(sym, f); return f; };
  capOf = (sym, D) => {
    const rs = filings(sym); if (!rs?.length) return null; const by = new Map();
    for (const r of rs) { if (r.asOf > D) continue; const c = by.get(r.period); if (!c || r.asOf < c.asOf) by.set(r.period, r); }
    const per = [...by.keys()].sort(); if (!per.length) return null; const q0 = per.at(-1); if ((Date.parse(D) - Date.parse(q0)) / dayMs > 150) return null;
    const target = addYear(q0), q1 = per.find((p) => Math.abs(Date.parse(p) - Date.parse(target)) <= 20 * dayMs); if (!q1) return null;
    const g = by.get(q0).cap / by.get(q1).cap - 1; if (g >= 0.8 || g <= -0.45) return { skip: 'split' }; return { g };
  };
}
// ---------- month-end cross-section ----------
const FROM = MKT === 'in' ? '2019-06' : '2017-06', HALFEND = MKT === 'in' ? '2022-06-30' : '2021-06-30';
const me = []; for (let t = 1; t < N - 1; t++) if (dates[t].slice(0, 7) !== dates[t + 1].slice(0, 7) && dates[t].slice(0, 7) >= FROM && dates[t].slice(0, 7) <= '2025-10' && t + 252 <= N - 1) me.push(t);
const GR = ['D1', 'D2', 'B1', 'N'], grp = Object.fromEntries(GR.map((k) => [k, []])), base = []; let skipped = 0, nodata = 0;
for (const t of me) {
  const D = dates[t], rows = [];
  for (const sym of syms) {
    const c = series.get(sym).c; if (!(c[t] > 0)) continue;
    if (MKT === 'in') { const raw = H.openRaw(sym, t)?.[1]; if (!(raw >= 20) || !(H.tv(sym, t - 19, t) >= 2e7)) continue; } else if (!(c[t] >= 5) || !(H.tv(sym, t - 19, t) >= 2e6)) continue;
    let c12 = NaN; for (let k = t + 252; k > t + 150; k--) if (c[k] > 0) { c12 = c[k] / c[t] - 1; break; } if (!Number.isFinite(c12)) continue;
    let top = NaN; if (t + 756 <= N - 1) { top = 0; for (let k = t + 1; k <= t + 756; k++) if (c[k] > top) top = c[k]; top = top / c[t]; }
    rows.push({ sym, t, c12, top, y: D.slice(0, 4), D });
  }
  if (rows.length < 100) continue;
  const m12 = med(rows.map((r) => r.c12)), q80 = rows.map((r) => r.c12).sort((a, b) => a - b)[Math.floor(rows.length * 0.8)];
  for (const r of rows) {
    r.ex = r.c12 - m12; r.topq = r.c12 >= q80; r.x3 = Number.isFinite(r.top) ? r.top >= 3 : null; base.push(r);
    const cp = capOf(r.sym, D); if (!cp) { nodata++; continue; } if (cp.skip) { skipped++; continue; }
    r.g = cp.g; if (cp.g >= 0.05) grp.D1.push(r); if (cp.g >= 0.15) grp.D2.push(r); if (cp.g <= -0.02) grp.B1.push(r); if (cp.g > -0.02 && cp.g < 0.05) grp.N.push(r);
  }
}
const HALF = (r) => (r.D <= HALFEND ? 'first' : 'second');
const cell = (E) => { const ex = E.map((r) => r.ex), s = [...ex].sort((a, b) => b - a), k = Math.floor(E.length * 0.05), x3 = E.filter((r) => r.x3 != null); return { n: E.length, med: med(ex), mean: mean(ex), exTop5: s.length > k ? mean(s.slice(k)) : NaN, topq: E.filter((r) => r.topq).length / (E.length || 1), x3: x3.length ? x3.filter((r) => r.x3).length / x3.length : NaN }; };
const bx3 = base.filter((r) => r.x3 != null); const out = [];
const log = (s) => { console.log(s); out.push(s); };
log(`DILUTION ${MKT === 'in' ? 'INDIA' : 'US'} | liquid stock-months ${base.length}; with capital growth ${GR.reduce((a, k) => (k === 'D2' ? a : a + grp[k].length), 0)}; skipped (split/bonus) ${skipped}; no data ${nodata}; base 3x ${f1(bx3.filter((r) => r.x3).length / bx3.length)}; base top-quintile 20%`);
const res = {};
for (const k of GR) {
  res[k] = {}; log('\n' + k + ({ D1: ' issuer g>=5%', D2: ' heavy issuer g>=15%', B1: ' net shrinker g<=-2%', N: ' neutral' })[k]);
  for (const h of ['first', 'second']) { const c = cell(grp[k].filter((r) => HALF(r) === h)); res[k][h] = c; log(`  ${h}: n ${c.n} median excess ${f1(c.med)} mean ${f1(c.mean)} ex-top5% ${f1(c.exTop5)} top-quintile ${f1(c.topq)} 3x ${f1(c.x3)}`); }
  const ys = [...new Set(base.map((r) => r.y))].sort(); log('  by year (median excess, n>=20): ' + ys.map((y) => { const E = grp[k].filter((r) => r.y === y); return E.length >= 20 ? `${y} ${f1(med(E.map((r) => r.ex)))}` : null; }).filter(Boolean).join(', '));
}
log('\nBAR (n>=300 per half, median excess <= -3 pts, top-quintile <= 16%, neutral median >= 3 pts above the group, both halves):');
for (const k of ['D1', 'D2']) { const ok = ['first', 'second'].every((h) => res[k][h].n >= 300 && res[k][h].med <= -0.03 && res[k][h].topq <= 0.16 && res.N[h].med - res[k][h].med >= 0.03); log(`  ${k}: ${ok ? 'PASS' : 'FAIL'}`); }
writeFileSync(`docs/replay/DILUTION-${MKT}-output.txt`, out.join('\n') + '\n');
