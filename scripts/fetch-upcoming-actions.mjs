// Upcoming corporate actions (ex-dates in the next 75 days) from NSE -> data/india/upcoming-actions.json. Keeps buyback, rights, bonus, split and demerger rows with the date each was first seen
// (a row stays after its ex-date so the forward record is complete). Feeds the buyback run-in paper book (CORPACT). Does not touch corp-actions.json, which drives price adjustment.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const H = { 'user-agent': UA, accept: '*/*', 'accept-language': 'en-US,en;q=0.9', referer: 'https://www.nseindia.com/' }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (u, h) => { let err; for (let a = 0; a < 4; a++) { try { return await fetch(u, { headers: h, signal: AbortSignal.timeout(25000) }); } catch (e) { err = e; await sleep(4000 * (a + 1)); } } throw err; };
let cookie = ''; for (const u of ['https://www.nseindia.com/', 'https://www.nseindia.com/companies-listing/corporate-filings-actions']) { try { const r = await get(u, { ...H, cookie }); const c = (r.headers.getSetCookie?.() || []).map((x) => x.split(';')[0]); if (c.length) cookie = [cookie, ...c].filter(Boolean).join('; '); } catch (e) { console.error('handshake failed for', u, String(e.cause ?? e)); } }
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const iso = (s) => { const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(s ?? ''); return m ? `${m[3]}-${String(MON[m[2].toLowerCase()]).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
const dmy = (d) => d.toISOString().slice(0, 10).split('-').reverse().join('-');
const typ = (s) => { s = (s || '').toLowerCase(); if (/buy ?back/.test(s)) return 'buyback'; if (/demerger|de-merger|spin|arrangement|scheme of/.test(s)) return 'demerger'; if (/bonus/.test(s)) return 'bonus'; if (/split|sub-?division|face value/.test(s)) return 'split'; if (/rights/.test(s)) return 'rights'; return null; };
const today = new Date(), to = new Date(Date.now() + 75 * 864e5), seenOn = today.toISOString().slice(0, 10), FILE = 'data/india/upcoming-actions.json';
let arr = [], status = '';
const API = `https://www.nseindia.com/api/corporates-corporateActions?index=equities&from_date=${dmy(today)}&to_date=${dmy(to)}`, NOCK = { 'user-agent': UA, accept: 'application/json', 'accept-language': 'en-US,en;q=0.9' };
// First try with no cookie handshake (the handshake pages time out from the runner but this call has answered, 2 Dec probe), then with the cookie and referer.
for (const hdr of [NOCK, { ...H, cookie, referer: 'https://www.nseindia.com/companies-listing/corporate-filings-actions' }]) for (let a = 0; a < 2 && !arr.length; a++) { try { const r = await fetch(API, { headers: hdr, signal: AbortSignal.timeout(20000) }); status = String(r.status); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} arr = Array.isArray(j) ? j : j?.data ?? []; if (arr.length < 30) { status = `stub list of ${arr.length} rows`; arr = []; } } catch (e) { status = 'error ' + (e.cause?.code || e.name); } if (!arr.length) await sleep(2500); }
if (!arr.length) { console.error('no rows, last status', status); process.exit(1); }
const store = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { rows: {} };
let added = 0, future = 0; for (const x of arr) { const ty = typ(x.subject), ex = iso(x.exDate); if (!ty || !ex || !x.symbol) continue; if (ex > seenOn) future++; const k = `${x.symbol}|${ty}|${ex}`; if (!store.rows[k]) { store.rows[k] = { symbol: x.symbol, type: ty, exDate: ex, recDate: iso(x.recDate), subject: x.subject, firstSeen: seenOn }; added++; } }
store.asOf = seenOn; writeFileSync(FILE, JSON.stringify(store, null, 1));
console.log('rows from NSE', arr.length, '| typed future rows', future, '| added', added, '| buyback in file', Object.values(store.rows).filter((r) => r.type === 'buyback').length);
