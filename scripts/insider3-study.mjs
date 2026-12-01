// INSIDER-3 (docs/replay/INSIDER-3-PREREG.md)
import { loadIndia, pc } from './lib/study-harness.mjs';
import { readFileSync } from 'node:fs';
import { gunzipSync as gz } from 'node:zlib'; import { readFileSync as rf } from 'node:fs';
const H = loadIndia(), { dates, series, syms, N } = H, segI = JSON.parse(readFileSync('data/india/segments.json', 'utf8')).industry, inf = JSON.parse(readFileSync('data/india/industry-inferred.json', 'utf8')).map, probe = JSON.parse(readFileSync('data/india/probe-industry-yf.json', 'utf8')); const IND = {}; for (const sym of H.syms) { const g = segI[sym] ?? inf[probe[sym]?.industry] ?? null; if (g) IND[sym] = g; }
const med = (a) => { const x = a.filter(Number.isFinite).sort((p, q) => p - q); return x.length ? x[x.length >> 1] : NaN; };
const raw = (sym, t) => H.openRaw(sym, t)?.[1] ?? NaN;
function feat(sym, t) {
  const c = series.get(sym).c, v = series.get(sym).v; if (!(c[t] > 0) || !(c[t - 252] > 0) || !(c[t - 126] > 0) || t < 504) return null;
  let mx2 = 0; for (let k = t - 503; k <= t; k++) if (c[k] > mx2) mx2 = c[k]; let hi = 0, hi60 = 0, lo60 = 1e18; for (let k = t - 251; k <= t; k++) if (c[k] > hi) hi = c[k]; for (let k = t - 59; k <= t; k++) if (c[k] > 0) { if (c[k] > hi60) hi60 = c[k]; if (c[k] < lo60) lo60 = c[k]; }
  let a = 0, b = 0, n = 0, a20 = 0, n20 = 0, a100 = 0, n100 = 0; for (let k = t - 125; k <= t; k++) if (c[k] > 0 && c[k - 1] > 0) { const r = c[k] / c[k - 1] - 1; a += r; b += r * r; n++; } for (let k = t - 99; k <= t; k++) if (c[k] > 0 && c[k - 1] > 0) { const r = Math.abs(c[k] / c[k - 1] - 1); a100 += r; n100++; if (k > t - 20) { a20 += r; n20++; } } if (n < 100) return null;
  let s200 = 0, n200 = 0; for (let k = t - 199; k <= t; k++) if (c[k] > 0) { s200 += c[k]; n200++; } let v50 = 0, nv = 0; for (let k = t - 50; k < t; k++) if (v[k] >= 0) { v50 += v[k]; nv++; }
  const tv = H.tv(sym, t - 19, t), tvo = H.tv(sym, t - 250, t - 125);
  return { mom6: c[t] / c[t - 126] - 1, mom12_1: c[t - 21] > 0 ? c[t - 21] / c[t - 252] - 1 : NaN, vol: Math.sqrt(b / n - (a / n) ** 2), dd2y: c[t] / mx2 - 1, belowHigh: c[t] / hi - 1, logTV: Math.log(tv), price: raw(sym, t), tvTrend: tv / tvo, tight: n20 > 15 && n100 > 80 ? (a20 / n20) / (a100 / n100) : NaN, volRatio: nv > 40 ? v[t] / (v50 / nv) : NaN, range60: hi60 / lo60, above200: n200 > 150 ? c[t] / (s200 / n200) - 1 : NaN, rs6: c[t] / c[t - 126] - 1 - H.idxRet(dates[t - 126], dates[t]) };
}
const FE = ['mom6', 'mom12_1', 'vol', 'dd2y', 'belowHigh', 'logTV', 'price', 'tvTrend', 'tight', 'volRatio', 'range60', 'above200', 'rs6'];
// cross-section distributions at month-ends
const me = []; for (let t = 130; t < N - 1; t++) if (dates[t].slice(0, 7) !== dates[t + 1].slice(0, 7)) me.push(t);
const dist = new Map(); const distAt = (t) => { if (dist.has(t)) return dist.get(t); const o = {}; for (const k of FE) o[k] = []; for (const sym of syms) { const c = series.get(sym).c; if (!(c[t] > 0) || !(raw(sym, t) >= 20) || !(H.tv(sym, t - 19, t) >= 2e7)) continue; const f = feat(sym, t); if (!f) continue; for (const k of FE) if (Number.isFinite(f[k])) o[k].push(f[k]); } for (const k of FE) o[k].sort((a, b) => a - b); dist.set(t, o); return o; };
const lastMe = (t) => { let lo = 0, hi = me.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (me[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r >= 0 ? me[r] : null; };
const rank = (arr, v) => { if (!arr.length || !Number.isFinite(v)) return NaN; let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } return lo / arr.length; };
// strategies
const T0 = H.t0('2011-02-01'), T1 = N - 1 - 800, ev = { M1: [], M3: [], M4: [], GC: [] }, last = { M1: new Map(), M3: new Map(), M4: new Map() };
const cutC = new Map(); const cut10 = (t) => { if (!cutC.has(t)) { const r = []; for (const sym of syms) { const c = series.get(sym).c; if (c[t] > 0 && c[t - 126] > 0 && H.tv(sym, t - 19, t) >= 2e7) r.push(c[t] / c[t - 126] - 1); } r.sort((a, b) => a - b); cutC.set(t, r[Math.floor(r.length * 0.9)]); } return cutC.get(t); };
for (let t = Math.max(T0, 504); t <= T1; t++) {
  const D = dates[t], g = H.green(D); const isME = dates[t].slice(0, 7) !== dates[t + 1].slice(0, 7);
  const gcRows = []; 
  for (const sym of syms) {
    const c = series.get(sym).c, v = series.get(sym).v, rp = raw(sym, t); if (!(c[t] > 0) || !(rp >= 20) || !(c[t - 126] > 0)) continue; const tv = H.tv(sym, t - 19, t); if (!(tv >= 2e7)) continue;
    if (g) { let hi = 0; for (let k = t - 251; k < t; k++) if (c[k] > hi) hi = c[k]; if (c[t] >= hi) {
      let s200 = 0, n200 = 0, v50 = 0, nv = 0, hi60 = 0, lo60 = 1e18; for (let k = t - 199; k <= t; k++) if (c[k] > 0) { s200 += c[k]; n200++; } for (let k = t - 50; k < t; k++) if (v[k] >= 0) { v50 += v[k]; nv++; } for (let k = t - 59; k <= t; k++) if (c[k] > 0) { if (c[k] > hi60) hi60 = c[k]; if (c[k] < lo60) lo60 = c[k]; }
      const am = (x, y) => { let s = 0, n = 0; for (let k = x; k <= y; k++) if (c[k] > 0 && c[k - 1] > 0) { s += Math.abs(c[k] / c[k - 1] - 1); n++; } return n > (y - x) * 0.8 ? s / n : NaN; };
      const tryR = (r, cond) => { if (!cond || t - (last[r].get(sym) ?? -1e9) < (126)) return; const tr = H.trade(sym, t, { trail: 0.35, hold: 780, cost: 0.013 }); if (!tr) return; last[r].set(sym, t); ev[r].push({ ...tr, sym, t }); };
      const above = c[t] > s200 / n200; tryR('M1', above && nv > 40 && v[t] >= 2 * (v50 / nv) && hi60 / lo60 <= 1.35); tryR('M4', above && am(t - 19, t) < 0.6 * am(t - 99, t)); tryR('M3', c[t - 126] > 0 && c[t] / c[t - 126] - 1 >= cut10(t));
    } }
    if (isME) gcRows.push({ sym, t, rp });
  }
  if (isME && gcRows.length > 100) { const dd = distAt(t), take = []; for (const { sym, rp } of gcRows) { const f = feat(sym, t); if (!f) continue; const pr = rank(dd.price, rp), pm = rank(dd.mom6, f.mom6), pt = rank(dd.tvTrend, f.tvTrend); if (pr < 0.2 && pm >= 0.8 && pt >= 0.8) take.push([sym, f.mom6]); } take.sort((a, b) => b[1] - a[1]); for (const [sym] of take.slice(0, 50)) { const tr = H.trade(sym, t, { trail: 0.35, hold: 780, cost: 0.02 }); if (tr) ev.GC.push({ ...tr, sym, t }); } }
}

const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const iso = (s) => { const m = /^(\d\d)-(\w{3})-(\d{4})/.exec(s ?? ''); return m && MON[m[2]] ? `${m[3]}-${MON[m[2]]}-${m[1]}` : null; };
const bySymRows = new Map(); let rowsN = 0, matched = 0; const symSet = new Set(syms);
for (let y = 2016; y <= 2025; y++) { const st = JSON.parse(gz(rf(`data/india/pit/${y}.json.gz`))); for (const r of st.rows) { const mode = r.m, mk = /market purchase|market sale/i.test(mode ?? ''); if (!mk) continue; const d = iso(r.d); if (!d || !(r.v >= 0)) continue; rowsN++; if (symSet.has(r.s)) matched++; const prom = /promoter/i.test(r.c ?? '') && !/relative of (the )?(directors|promoter parul)/i.test(r.c ?? ''); const buy = /purchase/i.test(mode), a = bySymRows.get(r.s) ?? []; a.push({ d, prom, buy, v: r.v, gain: Number.isFinite(r.a) && Number.isFinite(r.b) ? r.a - r.b : 0 }); bySymRows.set(r.s, a); } }
for (const a of bySymRows.values()) a.sort((p, q) => (p.d < q.d ? -1 : 1));

const mean = (a) => { const x = a.filter(Number.isFinite); return x.length ? x.reduce((p, q) => p + q, 0) / x.length : NaN; };
const f1 = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : 'n/a');
const addDays = (D, n) => new Date(new Date(D) - n * 864e5).toISOString().slice(0, 10);
function buying(sym, D) { const a = bySymRows.get(sym); if (!a) return false; const lo = addDays(D, 90); let b = 0, s = 0; for (const r of a) { if (r.d > D) break; if (r.d <= lo || !r.prom) continue; if (r.buy) b += r.v; else s += r.v; } return b - s >= 25e5; }
const cell = (E) => { const r = E.map((e) => e.ret), ex = E.map((e) => e.ret - (Number.isFinite(e.bench) ? e.bench : 0)), s = [...ex].sort((a, b) => b - a); return { n: E.length, mean: mean(r), med: med(r), ex: mean(ex), ex2: E.length > 2 ? s.slice(2).reduce((a, b) => a + b, 0) / (E.length - 2) : NaN }; };
const cutH = dates.findLastIndex((d) => d <= '2019-12-31'), t0 = H.t0('2016-06-01'), res = {}; const pooled = { disc: { w: [], o: [] }, val: { w: [], o: [] } };
for (const r of ['M1', 'M3', 'M4']) { res[r] = {}; console.log('\n' + r); for (const [hn, E0] of [['disc', ev[r].filter((e) => e.t >= t0 && e.t <= cutH)], ['val', ev[r].filter((e) => e.t > cutH)]]) { const W = E0.filter((e) => buying(e.sym, e.D)), O = E0.filter((e) => !buying(e.sym, e.D)); pooled[hn].w.push(...W); pooled[hn].o.push(...O); const a = cell(W), b = cell(O); res[r][hn] = { a, b }; console.log(`  ${hn}: with buying n ${a.n} mean ${f1(a.mean)} median ${f1(a.med)} excess ${f1(a.ex)} ex-best-2 ${f1(a.ex2)} | without n ${b.n} mean ${f1(b.mean)} median ${f1(b.med)} excess ${f1(b.ex)} | diff in excess ${f1(a.ex - b.ex)}`); } }
console.log('\npooled'); for (const hn of ['disc', 'val']) { const a = cell(pooled[hn].w), b = cell(pooled[hn].o); console.log(`  ${hn}: with n ${a.n} excess ${f1(a.ex)} median ${f1(a.med)} | without n ${b.n} excess ${f1(b.ex)} median ${f1(b.med)} | diff ${f1(a.ex - b.ex)}`); }
console.log('\nPASS CHECK:'); for (const r of ['M1', 'M3', 'M4']) { const ok = ['disc', 'val'].every((h) => { const { a, b } = res[r][h]; return a.n >= 100 && a.ex - b.ex >= 0.05 && a.ex2 > 0 && a.med >= b.med; }); console.log(' ', r, ok ? 'PASS' : 'fail'); }
