// Probe: why does the PIT market-wide call return nothing after early May 2026? Tries window sizes, a per-symbol call, other parameter spellings. Writes data/probe-pit.json.
import { writeFileSync } from 'node:fs';
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', referer: 'https://www.nseindia.com/', accept: 'application/json,text/plain,*/*' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => { try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) }); const t = await r.text(); return { status: r.status, len: t.length, head: t.slice(0, 300) }; } catch (e) { return { err: String(e) }; } };
await get('https://www.nseindia.com/'); await sleep(1000);
const B = 'https://www.nseindia.com/api/corporates-pit?index=equities';
const tests = {
  may_week1: `${B}&from_date=01-05-2026&to_date=07-05-2026`, may_week2: `${B}&from_date=08-05-2026&to_date=15-05-2026`, jun: `${B}&from_date=01-06-2026&to_date=30-06-2026`, oct_day: `${B}&from_date=15-10-2026&to_date=15-10-2026`, nov_30d: `${B}&from_date=20-10-2026&to_date=20-11-2026`,
  apr_day: `${B}&from_date=15-04-2026&to_date=15-04-2026`, rel_2026: `${B}&symbol=RELIANCE&from_date=01-01-2026&to_date=30-11-2026`, tcs_recent: `${B}&symbol=TCS&from_date=01-05-2026&to_date=30-11-2026`,
  no_dates: `${B}`, csv_oct: `${B}&from_date=01-10-2026&to_date=31-10-2026&csv=true`, no_index: `https://www.nseindia.com/api/corporates-pit?from_date=01-10-2026&to_date=31-10-2026`,
  pit_v2: 'https://www.nseindia.com/api/corporates-pit-v2?index=equities&from_date=01-10-2026&to_date=31-10-2026',
};
const out = {}; for (const [k, u] of Object.entries(tests)) { out[k] = { url: u, ...(await get(u)) }; await sleep(800); }
writeFileSync('data/probe-pit.json', JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.err ?? `${v.status} len ${v.len}`])), null, 1));
