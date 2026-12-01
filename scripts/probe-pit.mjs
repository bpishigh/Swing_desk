// Probe 3 (1 Dec 2026): SAST Regulation 29 (takeover-threshold) filings, market-wide windows across years. Writes data/probe-pit.json.
import { writeFileSync } from 'node:fs';
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', referer: 'https://www.nseindia.com/', accept: 'application/json,text/plain,*/*' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => { try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) }); const t = await r.text(); return { status: r.status, len: t.length, text: t }; } catch (e) { return { err: String(e) }; } };
await get('https://www.nseindia.com/'); await sleep(1000);
const out = {};
for (const [k, u] of Object.entries({
  m2016: 'from_date=01-03-2016&to_date=31-03-2016', m2018: 'from_date=01-03-2018&to_date=31-03-2018', y2019q: 'from_date=01-01-2019&to_date=31-03-2019', m2021: 'from_date=01-03-2021&to_date=31-03-2021', m2024: 'from_date=01-03-2024&to_date=31-03-2024', m2025: 'from_date=01-03-2025&to_date=31-03-2025', m2026may: 'from_date=01-05-2026&to_date=31-05-2026', m2026nov: 'from_date=01-11-2026&to_date=30-11-2026', y2013: 'from_date=01-01-2013&to_date=31-03-2013', y2014: 'from_date=01-03-2014&to_date=31-03-2014',
})) { const r = await get(`https://www.nseindia.com/api/corporate-sast-reg29?index=equities&${u}`); let j = null; try { j = JSON.parse(r.text); } catch {} const data = j?.data ?? (Array.isArray(j) ? j : null); out[k] = { status: r.status, len: r.len, n: data?.length ?? null, keys: data?.[0] ? Object.keys(data[0]) : null, first: data?.[0] ?? null, head: data ? undefined : (r.text ?? '').slice(0, 150) }; await sleep(900); }
writeFileSync('data/probe-pit.json', JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, `${v.status} n ${v.n}`]))));
