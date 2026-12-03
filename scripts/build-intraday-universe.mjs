// Liquid NSE universe as of the last stored session, for the intraday gap-fill collector. One-off helper.
import { loadIndia } from './lib/study-harness.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const H = loadIndia(), { dates, series, N, syms } = H, t = N - 1, out = [];
for (let k = 0; k < syms.length; k++) { const c = series.get(syms[k]).c, v = series.get(syms[k]).v; let s = 0, n = 0; for (let i = t - 19; i <= t; i++) if (c[i] > 0 && v[i] >= 0) { s += c[i] * v[i]; n++; } if (n >= 14 && s / n >= H.floor && H.openRaw(syms[k], t)?.[1] >= 20) out.push(syms[k]); }
mkdirSync('data/india', { recursive: true }); writeFileSync('data/india/intraday-universe.json', JSON.stringify({ asOf: dates[t], n: out.length, symbols: out }) + '\n'); console.log(dates[t], out.length);
