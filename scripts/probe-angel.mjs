// One-off probe: does Angel One SmartAPI return 1-minute NSE equity history for old dates? Reads credentials from environment (GitHub secrets); never writes them or the token.
// Output: data/source-test/angel-probe.json (counts, first and last bar times, last close). Manual only. Not a test of any strategy.
import { createHmac } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const { ANGEL_API_KEY: KEY, ANGEL_CLIENT_CODE: CODE, ANGEL_PIN: PIN, ANGEL_TOTP_SECRET: TS } = process.env;
if (!KEY || !CODE || !PIN || !TS) { console.error('missing one of ANGEL_API_KEY, ANGEL_CLIENT_CODE, ANGEL_PIN, ANGEL_TOTP_SECRET'); process.exit(1); }
const b32 = (s) => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const ch of s.replace(/[\s=]/g, '').toUpperCase()) bits += A.indexOf(ch).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); };
const totp = (secret) => { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000))); const h = createHmac('sha1', b32(secret)).update(c).digest(), o = h[h.length - 1] & 15, n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]; return String(n % 1e6).padStart(6, '0'); };
const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-UserType': 'USER', 'X-SourceID': 'WEB', 'X-ClientLocalIP': '127.0.0.1', 'X-ClientPublicIP': '127.0.0.1', 'X-MACAddress': '00:00:00:00:00:00', 'X-PrivateKey': KEY };
const BASE = 'https://apiconnect.angelbroking.com/rest';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = async (path, body, extra = {}) => { const r = await fetch(BASE + path, { method: 'POST', headers: { ...H, ...extra }, body: JSON.stringify(body) }); const t = await r.text(); try { return { http: r.status, j: JSON.parse(t) }; } catch { return { http: r.status, j: { raw: t.slice(0, 200) } }; } };
const login = await post('/auth/angelbroking/user/v1/loginByPassword', { clientcode: CODE, password: PIN, totp: totp(TS) });
if (!login.j?.data?.jwtToken) { console.error('login failed:', login.http, login.j?.message ?? login.j?.errorcode ?? JSON.stringify(login.j).slice(0, 200)); writeFileSync('data/source-test/angel-probe.json', JSON.stringify({ at: new Date().toISOString(), login: 'failed', http: login.http, message: login.j?.message ?? null }) + '\n'); process.exit(1); }
const auth = { Authorization: 'Bearer ' + login.j.data.jwtToken };
const STOCKS = { RELIANCE: '2885', SBIN: '3045' }, DAYS = ['2016-07-04', '2017-03-06', '2018-03-05', '2020-03-16', '2022-03-07', '2024-03-04'], rows = [];
for (const [name, tok] of Object.entries(STOCKS)) for (const d of DAYS) {
  const r = await post('/secure/angelbroking/historical/v1/getCandleData', { exchange: 'NSE', symboltoken: tok, interval: 'ONE_MINUTE', fromdate: `${d} 09:15`, todate: `${d} 15:30` }, auth);
  const c = r.j?.data ?? []; rows.push({ name, day: d, http: r.http, ok: r.j?.status ?? null, msg: r.j?.message ?? null, bars: c.length, first: c[0]?.[0] ?? null, last: c.at(-1)?.[0] ?? null, open: c[0]?.[1] ?? null, lastClose: c.at(-1)?.[4] ?? null, volSum: c.reduce((s, x) => s + (x[5] || 0), 0), zeroVolBars: c.filter((x) => !(x[5] > 0)).length });
  console.log(JSON.stringify(rows.at(-1))); await sleep(1500);
}
writeFileSync('data/source-test/angel-probe.json', JSON.stringify({ at: new Date().toISOString(), login: 'ok', rows }, null, 1) + '\n');
