// Promoter open-market buying (SEBI PIT disclosures, data/india/pit): which symbols have a promoter / promoter-group net open-market purchase of at least Rs 25 lakh disclosed in the last 90 days.
// Pure: stored rows in, symbol set out. Used by the INS-1 paper book (docs/replay/INSIDER-2-PREREG.md, L1). Only the disclosure date is used, never the transaction date.
export interface PitRow { s: string; d: string; c: string; m: string; v: number }
export const PROMOTER = { minNet: 25e5, days: 90 };
const MON: Record<string, string> = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
export const pitDate = (s: string | null | undefined): string | null => { const m = /^(\d\d)-(\w{3})-(\d{4})/.exec(s ?? ''); return m && MON[m[2]] ? `${m[3]}-${MON[m[2]]}-${m[1]}` : null; };
export function promoterBuyers(rows: PitRow[], date: string): Set<string> {
  const lo = new Date(new Date(date).getTime() - PROMOTER.days * 864e5).toISOString().slice(0, 10), net = new Map<string, number>();
  for (const r of rows) {
    const d = pitDate(r.d); if (!d || d > date || d <= lo || !(r.v >= 0)) continue;
    if (!/promoter/i.test(r.c ?? '') || /relative of (the )?(directors|promoter parul)/i.test(r.c ?? '')) continue;
    const buy = /market purchase/i.test(r.m ?? ''), sell = /market sale/i.test(r.m ?? ''); if (!buy && !sell) continue;
    net.set(r.s, (net.get(r.s) ?? 0) + (buy ? r.v : -r.v));
  }
  return new Set([...net].filter(([, v]) => v >= PROMOTER.minNet).map(([s]) => s));
}
