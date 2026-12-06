// Rebalancing suggestions and new-money sizing (Portfolio Manager phase 6, design sections 8 and 9.2). Pure. A suggestion is a dated list of actions, never an order.
// 1. New money goes first, to the classes furthest below target. 2. Only a class still above its band after that is sold down, and only from lots that may be sold (never the Swing book,
// never ELSS inside its 3-year lock-in, never a holding with no asset class), cheapest in tax first. 3. A sale below the minimum trade, or whose cost is too large a share of it, is skipped.
// Estimates exclude surcharge and cess; slab-rate lines are priced at the slab rate the person types (no figure while it is unset). Exit loads come from data/rules/exit-loads.json (typed, with evidence); a fund with no recorded load that was bought inside the usual window is flagged to check. At most one sale suggestion per class per quarter unless the drift passes twice the band.
import { TARGET_CLASSES,                  } from './allocation.js';
import { heldLong, shortUntil } from './ledger.js';

                                                                            
/** Routes `amount` of new money. Classes in `exclude` (over their band, or being sold) do not receive the money left after every shortfall is filled, but still fill their own shortfall to target (C-87, C-89). Shortfall = target × (capital + amount) − what is held. Fills shortfalls in proportion; any surplus is spread by target weight. Sums to `amount`, never negative. */
export function routeNewMoney(targets                                        , held                             , amount        , exclude                           = new Set())                                         {
  if (!(amount > 0)) return { lines: [], error: 'Enter an amount above zero.' };
  const base = TARGET_CLASSES.reduce((a, c) => a + (held[c] ?? 0), 0), total = base + amount;
  const sh = targets.map((t) => ({ cls: t.cls, target: t.target, short: Math.max(0, t.target * total - (held[t.cls] ?? 0)) }));
  const sumShort = sh.reduce((a, x) => a + x.short, 0);
  const lines              = sh.map((x) => {
    const open = sh.filter((t) => !exclude.has(t.cls)), w = (open.length ? open : sh).reduce((a, t) => a + t.target, 0) || 1, takesSurplus = !open.length || !exclude.has(x.cls);
    const amt = sumShort >= amount ? (x.short * amount) / sumShort : x.short + (takesSurplus ? (x.target * (amount - sumShort)) / w : 0);
    return { cls: x.cls, amount: amt, why: x.short > 0 ? `below target by ${Math.round(x.short).toLocaleString('en-IN')}` : 'at or above target; share by target weight' };
  }).filter((l) => l.amount > 0.5);
  return { lines };
}

/** What the new money does to the allocation, before any sale: the split of `amount` (as routeNewMoney, never to a class already over its band) and each class's share of `base + amount` afterwards, so the allocation view can show the effect. */
export function newMoneyEffect(targets                                        , held                             , amount        , band                            , toEdge         , base        )                                                                                                                                                                              {
  const over0 = new Set(Object.keys(sellNeeds(targets, held, band, {}, toEdge))                 ), r = routeNewMoney(targets, held, amount, over0), add                                       = {};
  for (const l of r.lines) add[l.cls] = l.amount;
  const denom = base + (amount > 0 ? amount : 0), after                                       = {};
  for (const c of TARGET_CLASSES) after[c] = denom > 0 ? ((held[c] ?? 0) + (add[c] ?? 0)) / denom : 0;
  const out = (sh                            ) => targets.filter((t) => Math.abs(sh(t.cls) - t.target) > band(t.cls)).length;
  return { ...r, add, after, outsideBefore: out((c) => (base > 0 ? (held[c] ?? 0) / base : 0)), outsideAfter: out((c) => after[c] ?? 0) };
}

                                                                                                                                                                                                                                                                               
                                                                                                     
/** A recorded exit load: sold within `days` of purchase costs `pct` (fraction) of the sale value. */
/** `days`/`pct` are the first (steepest) tier. `tiers` lists every step (sold before `days` old, the fund charges `pct`); `free` is the share of units that leave with no load. */
                                                                                                               
/** Load fraction charged on a full sale of a lot this many days old (0 when none applies). */
export const loadRate = (e                             , age        )         => { if (!e) return 0; const t = (e.tiers?.length ? e.tiers : [{ days: e.days, pct: e.pct }]).slice().sort((a, b) => a.days - b.days).find((x) => age < x.days); return t ? t.pct * (1 - (e.free ?? 0)) : 0; };
/** A load fraction as a percent: two places normally, four for the tiny liquid-fund loads. */
export const fmtLoad = (f        )         => (f >= 0.001 ? (100 * f).toFixed(2) : (100 * f).toFixed(4));
/** Day count after purchase when the last tier stops charging. */
export const loadEndDays = (e          )         => Math.max(e.days, ...(e.tiers ?? []).map((x) => x.days));
                                                                                                                                                                                                                                            
                                                                                           
                                                                                                                                                                       
                                                                                                                                                                                                                                                         

const days = (a        , b        ) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
export function isLong(rules       , l         , today        )                 {
  const r = rules.types[l.type]; if (!r || r.long_after_days === null || r.long_after_days === undefined) return null;
  if (r.deemed_short_if_bought_on_or_after && l.date >= r.deemed_short_if_bought_on_or_after) return false;
  return heldLong(l.date, today, r.long_after_days);
}
/** Days from `today` until a short-term lot turns long-term (the day after its 12- or 24-month date); 0 or less once long. */
export function daysToLong(rules       , l         , today        )                {
  const r = rules.types[l.type]; if (!r || r.long_after_days === null || r.long_after_days === undefined) return null;
  if (r.deemed_short_if_bought_on_or_after && l.date >= r.deemed_short_if_bought_on_or_after) return null;
  return days(today, shortUntil(l.date, r.long_after_days)) + 1;
}
/** Sale order from the design: Exit-verdict names, Weak-fund lots (C-90), loss lots, long-term equity (exemption applies), other long-term, short-term. */
function groupOf(rules       , l         , today        , exit             , weak              = new Set())                                              {
  const long = isLong(rules, l, today) ?? false, gain = (l.price - l.unitCost) * l.qty, ex = rules.types[l.type]?.exemption;
  if (exit.has(l.name)) return { g: 0, label: 'Exit verdict: already a sale', long };
  if (weak.has(l.name)) return { g: 1, label: 'Weak fund', long };   // C-90
  if (gain < 0) return { g: 1.5, label: 'loss lot', long };
  if (long && ex) return { g: 2, label: 'long-term, equity exemption', long };
  if (long) return { g: 3, label: 'long-term', long };
  return { g: 4, label: 'short-term', long };
}
/** True when a recorded exit load still applies to this lot today. */
export const inLoad = (l         , today        )          => loadRate(l.exitLoad, days(l.date, today)) > 0;
export function planSales(lots           , need                                      , ctx                                                                                                                                                                                                  )           {
  const exit = ctx.exit ?? new Set        (), plan           = { lines: [], skipped: [], unmet: [], taxTotal: 0, slabGains: 0 };
  let exemption = ctx.exemptionLeft ?? 125000;
  for (const cls of TARGET_CLASSES) {
    let left = need[cls] ?? 0; if (!(left > 0)) continue;
    const cands = lots.filter((l) => l.assetClass === cls && l.book !== 'Swing' && !l.locked && l.qty > 0 && l.price > 0).map((l) => ({ l, ...groupOf(ctx.rules, l, ctx.today, exit, ctx.weak) }))
      .sort((a, b) => a.g - b.g || Number(inLoad(a.l, ctx.today)) - Number(inLoad(b.l, ctx.today)) || (a.l.price - a.l.unitCost) / a.l.price - (b.l.price - b.l.unitCost) / b.l.price);
    for (const c of cands) {
      if (left <= 0.5) break;
      const l = c.l, lotValue = l.qty * l.price; let qty = lotValue <= left ? l.qty : (left / l.price);
      qty = l.kind === 'Fund' ? Math.floor(qty * 1000) / 1000 : Math.floor(qty);
      if (qty <= 0) continue;
      const value = qty * l.price, gain = qty * (l.price - l.unitCost), rule = ctx.rules.types[l.type]?.rules.filter((r) => r.transfer_from <= ctx.today).sort((a, b) => b.transfer_from.localeCompare(a.transfer_from))[0];
      let tax                = null, usedFree = 0;
      if (gain <= 0) tax = 0;
      else if (rule) {
        const rate = c.long ? rule.ltcg : rule.stcg;
        if (rate === 'slab') { if (ctx.slabRate && ctx.slabRate > 0) tax = gain * ctx.slabRate; else { tax = null; plan.slabGains += gain; } }
        else if (typeof rate === 'number') { const free = c.long && ctx.rules.types[l.type].exemption ? Math.min(exemption, gain) : 0; usedFree = free; tax = (gain - free) * rate; }
      }
      const charges = ctx.chargesOf ? ctx.chargesOf(value, l.type) : 0, load = value * loadRate(l.exitLoad, days(l.date, ctx.today)), cost = (tax ?? 0) + charges + load;
      const checkDays = ctx.settings.exitLoadCheckDays ?? 365, loadNote = l.kind === 'Fund' && l.exitLoad === undefined && days(l.date, ctx.today) < checkDays ? `bought ${days(l.date, ctx.today)} days ago and no exit load is recorded for this fund: check the load before selling` : load > 0 ? `exit load ${fmtLoad(loadRate(l.exitLoad, days(l.date, ctx.today)))}% applies until ${new Date(Date.parse(l.date) + loadEndDays(l.exitLoad ) * 86400000).toISOString().slice(0, 10)}` : undefined;
      if (value < ctx.settings.minTrade) { plan.skipped.push({ name: l.name, cls, value, why: `below the minimum trade of ₹${ctx.settings.minTrade.toLocaleString('en-IN')}` }); continue; }
      if (c.g !== 0 && cost > ctx.settings.maxCostShare * value) { plan.skipped.push({ name: l.name, cls, value, why: `cost ₹${Math.round(cost).toLocaleString('en-IN')}${load > 0 ? ' (including an exit load)' : ''} is ${(100 * cost / value).toFixed(1)}% of the sale, above the ${(100 * ctx.settings.maxCostShare).toFixed(0)}% limit` }); continue; }
      plan.lines.push({ account: l.account, name: l.name, cls, qty, value, gain, long: c.long, tax, charges, group: c.label, reason: `${c.label}; bought ${l.date}`, load, loadNote });
      exemption -= usedFree; plan.taxTotal += tax ?? 0; left -= value;
    }
    if (left > 0.5) plan.unmet.push({ cls, short: left, why: 'not enough sellable lots (Swing book, locked ELSS, unclassified, below the minimum trade or too costly are never sold here)' });
  }
  return plan;
}
/** Amount to sell per class after new money: down to target, for classes still above target + band. */
/** Amount each class is over its band. `toEdge` (C-86, the adopted default) sells only back to the band edge; false sells back to target. */
export function sellNeeds(targets                                        , held                             , band                            , newMoney                                       = {}, toEdge = false)                                       {
  const total = TARGET_CLASSES.reduce((a, c) => a + (held[c] ?? 0) + (newMoney[c] ?? 0), 0), out                                       = {};
  for (const t of targets) { const cur = (held[t.cls] ?? 0) + (newMoney[t.cls] ?? 0); if (total > 0 && cur / total > t.target + band(t.cls)) out[t.cls] = cur - (t.target + (toEdge ? band(t.cls) : 0)) * total; }
  return out;
}

/** One sale suggestion per class per quarter (design 9.2): a class acted on this calendar quarter is held back unless its drift has passed `multiple` x its band. `acted` maps class -> date it was last acted on. */
export function quarterOf(d        )         { return d.slice(0, 4) + 'Q' + (Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1); }
export function applyQuarterCap(need                                      , ctx                                                                                                                                                                                           )                                                                                              {
  const total = TARGET_CLASSES.reduce((a, c) => a + (ctx.held[c] ?? 0), 0), m = ctx.multiple ?? 2, out                                       = {}, held                                        = [];
  for (const [c, v] of Object.entries(need)                           ) {
    const when = ctx.acted[c], t = ctx.targets.find((x) => x.cls === c)?.target ?? 0, drift = total > 0 ? (ctx.held[c] ?? 0) / total - t : 0;
    if (when && quarterOf(when) === quarterOf(ctx.today) && drift <= m * ctx.band(c)) held.push({ cls: c, since: when }); else out[c] = v;
  }
  return { need: out, held };
}
