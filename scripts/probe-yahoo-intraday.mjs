// One-off: does Yahoo's chart API give NSE intraday bars from a GitHub runner, and how far back? Manual only.
import { writeFileSync } from 'node:fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const T = [['RELIANCE.NS', '5m', '60d'], ['TCS.NS', '5m', '60d'], ['ZEEL.NS', '5m', '60d'], ['^NSEI', '5m', '60d'], ['RELIANCE.NS', '1m', '7d'], ['RELIANCE.NS', '15m', '60d'], ['TCS.NS', '5m', '1mo']];
const out = { at: new Date().toISOString(), results: {} };
for (const [s, iv, rg] of T) { const key = `${s} ${iv} ${rg}`, t0 = Date.now();
  for (const host of ['query1', 'query2']) { try { const r = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=${iv}&range=${rg}`, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(25000) }); const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch {}
      const res = j?.chart?.result?.[0], ts = res?.timestamp ?? [], q = res?.indicators?.quote?.[0];
      const ist = (u) => new Date(u * 1000 + 19800000).toISOString().replace('T', ' ').slice(0, 16);
      const days = new Set(ts.map((u) => ist(u).slice(0, 10)));
      out.results[key] = { host, status: r.status, ms: Date.now() - t0, bars: ts.length, sessions: days.size, first: ts.length ? ist(ts[0]) : null, last: ts.length ? ist(ts[ts.length - 1]) : null, firstBarOfLastDay: ts.length ? ist(ts.find((u) => ist(u).slice(0, 10) === [...days].pop())) : null, nullBars: q ? q.close.filter((x) => x == null).length : null, sample: q && ts.length ? [ist(ts[0]), q.open[0], q.high[0], q.low[0], q.close[0], q.volume[0]] : null, err: j?.chart?.error?.description ?? (res ? null : txt.slice(0, 160)) }; if (res) break; } catch (e) { out.results[key] = { host, error: String(e.cause?.code || e.name || e), ms: Date.now() - t0 }; } }
  console.log(key, JSON.stringify(out.results[key]).slice(0, 300)); await new Promise((r) => setTimeout(r, 1500)); }
writeFileSync('data/probe-yahoo-intraday.json', JSON.stringify(out, null, 1));
