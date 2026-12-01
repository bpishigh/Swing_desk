// Probe 2 (1 Dec 2026): the new NSE insider list endpoint corporates-pit-gg and the XBRL file per filing. Writes data/probe-pit.json.
import { writeFileSync } from 'node:fs';
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', referer: 'https://www.nseindia.com/', accept: 'application/json,text/plain,*/*' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => { try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) }); const t = await r.text(); return { status: r.status, len: t.length, text: t }; } catch (e) { return { err: String(e) }; } };
await get('https://www.nseindia.com/'); await sleep(1000);
const B = 'https://www.nseindia.com/api/corporates-pit-gg?index=equities';
const out = {};
for (const [k, q] of Object.entries({ day: 'from_date=13-11-2026&to_date=13-11-2026', may: 'from_date=03-05-2026&to_date=31-05-2026', week: 'from_date=23-11-2026&to_date=30-11-2026', all: 'from_date=01-05-2026&to_date=30-11-2026', apr: 'from_date=01-04-2026&to_date=30-04-2026', y2025: 'from_date=01-06-2025&to_date=30-06-2025' })) {
  const r = await get(`${B}&${q}`); let j = null; try { j = JSON.parse(r.text); } catch {} const data = j?.data ?? (Array.isArray(j) ? j : null);
  out[k] = { q, status: r.status, len: r.len, n: data?.length ?? null, keys: data?.[0] ? Object.keys(data[0]) : null, first: data?.[0] ?? null, head: data ? undefined : (r.text ?? '').slice(0, 200) }; await sleep(800); }
const sample = out.day.first?.xmlFileName ? [out.day.first] : [];
const lst = (await (async () => { const r = await get(`${B}&from_date=13-11-2026&to_date=13-11-2026`); try { return JSON.parse(r.text).data; } catch { return []; } })()) ?? [];
out.xml = [];
for (const f of lst.slice(0, 3)) { const r = await get(f.xmlFileName); out.xml.push({ url: f.xmlFileName, symbol: f.symbol, status: r.status, len: r.len, head: (r.text ?? '').slice(0, 1500), tags: [...new Set([...(r.text ?? '').matchAll(/<(?:\w+:)?(\w+)[ >]/g)].map((m) => m[1]))].filter((t) => /Securit|Person|Mode|Categ|Date|Value|Disclosure/i.test(t)).slice(0, 40) }); await sleep(1500); }
writeFileSync('data/probe-pit.json', JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k]) => k !== 'xml').map(([k, v]) => [k, `${v.status} len ${v.len} n ${v.n}`])), null, 1), out.xml.map((x) => `${x.symbol} ${x.status} ${x.len}`));
