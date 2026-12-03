// GAPFILL collector (docs/replay/GAPFILL-PREREG.md): per symbol and session keep six numbers from Yahoo's 5-minute bars (last 60 sessions).
// Row: [date, open of 09:15 bar, close of 09:15 bar, open of 09:30 bar, open of 10:00 bar, close of 15:25 bar]. Manual workflow only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const U = JSON.parse(readFileSync('data/india/intraday-universe.json', 'utf8')), out = { asOf: U.asOf, source: 'Yahoo chart API 5m, range 60d', cols: ['date', 'o0915', 'c0915', 'o0930', 'o1000', 'c1525'], bars: {}, failed: [] };
const ist = (u) => new Date(u * 1000 + 19800000).toISOString(), r2 = (x) => (x == null ? null : Math.round(x * 100) / 100), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function one(sym) {
  for (let a = 0; a < 3; a++) for (const host of ['query1', 'query2']) { try {
    const r = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym + '.NS')}?interval=5m&range=60d`, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(25000) });
    if (r.status === 429) { await sleep(5000 * (a + 1)); continue; } if (!r.ok) continue; const j = await r.json(), res = j?.chart?.result?.[0]; if (!res?.timestamp) continue; const q = res.indicators.quote[0], by = {};
    res.timestamp.forEach((u, i) => { const s = ist(u), d = s.slice(0, 10), hm = s.slice(11, 16); (by[d] ??= {})[hm] = [q.open[i], q.close[i]]; });
    const rows = []; for (const d of Object.keys(by).sort()) { const b = by[d], f = b['09:15']; if (!f || f[0] == null) continue; rows.push([d, r2(f[0]), r2(f[1]), r2(b['09:30']?.[0]), r2(b['10:00']?.[0]), r2(b['15:25']?.[1])]); }
    return rows; } catch { await sleep(1000); } }
  return null;
}
let i = 0, done = 0; const syms = U.symbols;
await Promise.all(Array.from({ length: 4 }, async () => { while (i < syms.length) { const s = syms[i++], rows = await one(s); if (rows?.length) out.bars[s] = rows; else out.failed.push(s); if (++done % 200 === 0) console.log(done, 'of', syms.length, 'failed', out.failed.length); await sleep(150); } }));
mkdirSync('data/india/intraday', { recursive: true }); writeFileSync('data/india/intraday/gapfill-60d.json', JSON.stringify(out) + '\n'); console.log('symbols', Object.keys(out.bars).length, 'failed', out.failed.length);
