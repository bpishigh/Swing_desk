// Insider (SEBI PIT) disclosures in the new NSE format (circular NSE/CML/2026/12, from 3 May 2026): list from /api/corporates-pit-gg, transactions from each filing's XBRL file. Appends promoter / director / KMP rows to data/india/pit/<year>.json.gz in the same compact shape as the old feed (s symbol, d disclosure date DD-Mon-YYYY, c category, t type, n quantity, v value Rs, m mode, ty security type, b holding % before (null here), a holding % after). Index of processed filings in data/india/pit/v2-index.json (appId -> symbol, date); revisions replace the filing they revise. Resumable and polite (about 2 files a second).
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', referer: 'https://www.nseindia.com/', accept: 'application/json,text/plain,*/*' };
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split('=')[1];
const from = arg('from', '2026-05-03'), to = arg('to', new Date().toISOString().slice(0, 10)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) }); if (r.status === 200) return await r.text(); } catch {} await sleep(2000 * (i + 1)); } return null; };
await get('https://www.nseindia.com/'); await sleep(1000);
const dmy = (s) => `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}`;
mkdirSync('data/india/pit', { recursive: true });
const IDX = 'data/india/pit/v2-index.json', idx = existsSync(IDX) ? JSON.parse(readFileSync(IDX, 'utf8')) : {};
const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const yearOf = (d) => Number(d.slice(7, 11));
const store = {}; const load = (y) => { if (store[y]) return store[y]; const p = `data/india/pit/${y}.json.gz`; return (store[y] = existsSync(p) ? JSON.parse(gunzipSync(readFileSync(p))) : { year: y, months: {}, rows: [] }); };
const save = () => { for (const [y, st] of Object.entries(store)) writeFileSync(`data/india/pit/${y}.json.gz`, gzipSync(JSON.stringify(st))); writeFileSync(IDX, JSON.stringify(idx) + '\n'); };
// 1. list, by month windows
const list = []; const d0 = new Date(from + 'T00:00:00Z'), d1 = new Date(to + 'T00:00:00Z');
for (let a = new Date(d0); a <= d1;) { const b = new Date(Math.min(d1, new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)))); const t = await get(`https://www.nseindia.com/api/corporates-pit-gg?index=equities&from_date=${dmy(a.toISOString().slice(0, 10))}&to_date=${dmy(b.toISOString().slice(0, 10))}`); await sleep(700); let j; try { j = t ? JSON.parse(t) : null; } catch { j = null; } if (j?.data) list.push(...j.data); else console.error('list failed', a.toISOString().slice(0, 10)); a = new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate() + 1)); }
const fresh = list.filter((f) => !idx[f.appId]).sort((x, y) => Number(x.appId) - Number(y.appId));
console.log(`listed ${list.length}, new ${fresh.length}`);
const TAGS = { NameOfThePerson: 'person', CategoryOfPerson: 'c', SecuritiesAcquiredOrDisposedTransactionType: 't', ModeOfAcquisitionOrDisposal: 'm', SecuritiesAcquiredOrDisposedNumberOfSecurity: 'n', SecuritiesAcquiredOrDisposedValueOfSecurity: 'v', SecuritiesHeldPostAcquistionOrDisposalPercentageOfShareholding: 'a', TypeOfSecurity: 'ty' };
let done = 0, fail = 0, rowsN = 0, modes = {};
for (const f of fresh) {
  const x = await get(f.xmlFileName); await sleep(450); if (x == null) { fail++; continue; }
  const rows = {}; for (const m of x.matchAll(/<in-bse-co:(\w+)[^>]*contextRef="(Disclosure\d+)"[^>]*>([^<]*)</g)) { const k = TAGS[m[1]]; if (k) (rows[m[2]] ??= {})[k] = m[3].trim(); }
  if (!Object.keys(rows).length) { fail++; continue; }
  const d = (f.broadcastDateTime ?? '').slice(0, 11); const keep = [];
  for (const r of Object.values(rows)) { if (!/promoter|director|key managerial|kmp|immediate relative/i.test(r.c ?? '')) continue; const pct = Number(r.a); keep.push({ s: f.symbol, d, f: d, c: r.c, t: r.t, n: Number(r.n), v: Number(r.v), m: r.m, ty: r.ty ?? '', b: null, a: Number.isFinite(pct) ? pct * 100 : NaN, app: f.appId }); modes[r.m] = (modes[r.m] ?? 0) + 1; }
  const st = load(yearOf(d)); if (f.typeOfSubmission === 'Revision' && f.prevAppId) { for (const s of Object.values(store)) s.rows = s.rows.filter((r) => r.app !== f.prevAppId); const p = new Set([f.prevAppId]); for (const [k, v] of Object.entries(idx)) if (p.has(k)) v.replaced = f.appId; }
  st.rows.push(...keep); idx[f.appId] = { s: f.symbol, d, kept: keep.length }; rowsN += keep.length; done++; if (done % 400 === 0) { save(); console.log(`...${done}`); }
}
save(); console.log(JSON.stringify({ done, fail, rowsN, modes })); if (fail > fresh.length * 0.1) { console.error('too many failures'); process.exit(1); }
