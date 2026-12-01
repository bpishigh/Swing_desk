// FINRA biweekly short-interest files (public) -> data/us/short/<year>.json.gz = { year, dates: { 'YYYY-MM-DD': { SYM: [shortShares, avgDailyVolume, daysToCover] } } }.
// Exchange-listed names only (market class not OTC/OTCBB). Tries every weekday of the year; a 404 means no file that day. Usage: node scripts/backfill-short.mjs --year=2019
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
const year = Number(process.argv.find((a) => a.startsWith('--year='))?.slice(7) ?? new Date().getUTCFullYear());
mkdirSync('data/us/short', { recursive: true }); const file = `data/us/short/${year}.json.gz`;
const out = existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file))) : { year, dates: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let fetched = 0, missing = 0, errors = 0;
for (let m = 0; m < 12; m++) for (let d = 1; d <= 31; d++) {
  const dt = new Date(Date.UTC(year, m, d)); if (dt.getUTCMonth() !== m || [0, 6].includes(dt.getUTCDay())) continue; if (dt > new Date()) continue;
  const iso = dt.toISOString().slice(0, 10), ymd = iso.replace(/-/g, ''); if (out.dates[iso]) continue;
  let r; try { r = await fetch(`https://cdn.finra.org/equity/otcmarket/biweekly/shrt${ymd}.csv`, { headers: { 'user-agent': 'swing-desk research (noreply@github.com)' } }); } catch { errors++; continue; }
  if (r.status === 404 || r.status === 403) { missing++; continue; } if (!r.ok) { errors++; continue; }
  const lines = (await r.text()).split(/\r?\n/).filter(Boolean), hdr = lines[0].split('|'), ix = (n) => hdr.indexOf(n);
  const iS = ix('symbolCode'), iM = ix('marketClassCode'), iC = ix('currentShortPositionQuantity'), iA = ix('averageDailyVolumeQuantity'), iD = ix('daysToCoverQuantity'); if (iS < 0 || iC < 0) { errors++; continue; }
  const rows = {}; for (const l of lines.slice(1)) { const p = l.split('|'); if (/^OTC/.test(p[iM])) continue; rows[p[iS]] = [Number(p[iC]), Number(p[iA]), Number(p[iD])]; }
  out.dates[iso] = rows; fetched++; await sleep(120);
}
writeFileSync(file, gzipSync(JSON.stringify(out)));
console.log(year, 'files', Object.keys(out.dates).length, 'new', fetched, 'missing days', missing, 'errors', errors);
