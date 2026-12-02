// One-off: which forward corporate-action sources answer from a GitHub runner? NSE's API times out here (corp-actions list stale since 20 Nov; upcoming-actions never wrote a file). Manual only.
import { writeFileSync } from 'node:fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, ''), now = new Date(), to = new Date(Date.now() + 75 * 864e5);
const BSEH = { 'user-agent': UA, accept: 'application/json, text/plain, */*', origin: 'https://www.bseindia.com', referer: 'https://www.bseindia.com/corporates/corporate_act.html' };
const WEB = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,*/*', 'accept-language': 'en-US,en;q=0.9' };
const T = [
  ['bse_default_forthcoming', `https://api.bseindia.com/BseIndiaAPI/api/DefaultData/w?Fdate=${ymd(now)}&Purposecode=&TDate=${ymd(to)}&ddlcategorys=E&ddlindustrys=&scripcode=&segment=0&strSearch=S`, BSEH],
  ['bse_corpaction_forthcoming', `https://api.bseindia.com/BseIndiaAPI/api/CorporateAction/w?scripcode=&Fdate=${ymd(now)}&TDate=${ymd(to)}`, BSEH],
  ['bse_corporate_act_page', 'https://www.bseindia.com/corporates/corporate_act.html', WEB],
  ['chittorgarh_buyback', 'https://www.chittorgarh.com/report/latest-buyback-issues-in-india/80/', WEB],
  ['nse_home', 'https://www.nseindia.com/', WEB],
  ['nse_archives_home', 'https://nsearchives.nseindia.com/', WEB],
  ['nse_actions_api_nocookie', `https://www.nseindia.com/api/corporates-corporateActions?index=equities`, { ...WEB, accept: 'application/json' }],
];
const out = { at: new Date().toISOString(), runner: 'github-actions', results: {} };
for (const [k, u, h] of T) { const t0 = Date.now(); try { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(30000), redirect: 'follow' }); const b = await r.text(); out.results[k] = { status: r.status, bytes: b.length, ms: Date.now() - t0, head: b.slice(0, 280).replace(/\s+/g, ' '), hasRecordDate: /record date/i.test(b), hasBuyback: /buy ?back/i.test(b) }; } catch (e) { out.results[k] = { error: String(e.cause?.code || e.name || e), ms: Date.now() - t0 }; } console.log(k, JSON.stringify(out.results[k]).slice(0, 200)); }
writeFileSync('data/probe-actions-sources.json', JSON.stringify(out, null, 1));
