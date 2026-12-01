// Backfill of SAST Regulation 29 (takeover-threshold) filings, market-wide, by month window, from NSE /api/corporate-sast-reg29, into data/india/sast/<year>.json.gz. Public data only. Resumable: a month already stored is skipped (current month always refreshed). Used by docs/replay/SAST-PREREG.md.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', referer: 'https://www.nseindia.com/', accept: 'application/json,text/plain,*/*' };
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split('=')[1];
const from = arg('from', '2016-01'), to = arg('to', new Date().toISOString().slice(0, 7)), nowM = new Date().toISOString().slice(0, 7), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(90000) }); if (r.status === 200) return await r.text(); } catch {} await sleep(2000 * (i + 1)); } return null; };
await get('https://www.nseindia.com/'); await sleep(1000);
const dmy = (d) => `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`;
mkdirSync('data/india/sast', { recursive: true });
const MON = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
const iso = (s) => { const m = /^(\d\d)-(\w{3})-(\d{4})/.exec(s ?? ''); return m && MON[m[2].toUpperCase()] ? `${m[3]}-${MON[m[2].toUpperCase()]}-${m[1]}` : null; };
const keep = (r) => ({ s: r.symbol, d: iso(r.timestamp) ?? iso(r.time), app: r.application_no, reg: r.regType, sa: r.acqSaleType, mode: r.acquisitionMode, st: r.acqType, pt: r.promoterType, who: r.acquirerName, acq: Number(r.noOfShareAcq), sale: Number(r.noOfShareSale), aft: Number(r.noOfShareAft), pAcq: Number(r.totAcqShare), pSale: Number(r.totSaleShare), pAft: Number(r.totAftShare), when: r.acquirerDate });
const bad = [];
for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
  const p = `data/india/sast/${y}.json.gz`; const st = existsSync(p) ? JSON.parse(gunzipSync(readFileSync(p))) : { year: y, months: {}, rows: [] };
  for (let m = 1; m <= 12; m++) { const key = `${y}-${String(m).padStart(2, '0')}`; if (key < from || key > to || (st.months[key] && key < nowM)) continue;
    const a = new Date(Date.UTC(y, m - 1, 1)), b = new Date(Date.UTC(y, m, 0)); const t = await get(`https://www.nseindia.com/api/corporate-sast-reg29?index=equities&from_date=${dmy(a)}&to_date=${dmy(b)}`); await sleep(700);
    let j; try { j = t ? JSON.parse(t) : null; } catch { j = null; } const arr = Array.isArray(j) ? j : j?.data; if (!Array.isArray(arr)) { bad.push(key); continue; }
    st.rows = st.rows.filter((r) => !(r.d ?? '').startsWith(key)); st.rows.push(...arr.map(keep).filter((r) => r.d)); st.months[key] = { total: arr.length }; console.log(key, arr.length);
    writeFileSync(p, gzipSync(JSON.stringify(st))); }
}
if (bad.length) { console.error('FAILED months: ' + bad.join(' ')); process.exit(1); }
