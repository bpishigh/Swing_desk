// Total-return daily history for a few ETFs from Tiingo (adjClose includes dividends). Usage: node scripts/fetch-tiingo-tr.mjs SPY,EFA,IEF,GLD [--from=2004-01-01]
// Writes data/us/hist-tr/<SYM>.json.gz = { sym, src, bars: [date, close, adjClose] }. Needs TIINGO_KEY.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const syms = (process.argv[2] ?? 'SPY').split(','); const from = process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? '2004-01-01';
const KEY = process.env.TIINGO_KEY; if (!KEY) { console.error('TIINGO_KEY not set'); process.exit(1); }
mkdirSync('data/us/hist-tr', { recursive: true });
for (const s of syms) {
  const r = await fetch(`https://api.tiingo.com/tiingo/daily/${s}/prices?startDate=${from}&token=${KEY}`, { headers: { 'Content-Type': 'application/json' } });
  if (!r.ok) { console.error(s, r.status, (await r.text()).slice(0, 120)); process.exitCode = 1; continue; }
  const j = await r.json(); const bars = j.map((x) => [x.date.slice(0, 10), x.close, x.adjClose]);
  writeFileSync(`data/us/hist-tr/${s}.json.gz`, gzipSync(JSON.stringify({ sym: s, src: 'tiingo', bars })));
  console.log(s, bars.length, bars[0]?.[0], bars.at(-1)?.[0]);
  await new Promise((x) => setTimeout(x, 1500));
}
