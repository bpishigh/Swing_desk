# TREND-LAYER: does a monthly trend filter across a few asset classes cut the drawdown, and at what return cost? India and US together. Registered 1 Dec 2026, before the run
Paper only; not financial advice. Rule C-169 (adopted 10 Nov, parked as a book); this is a one-off replay, no book is built. Rule is Faber (2007), 10-month average, nothing is fitted. All price series have been seen in other desk tests; no parameter here is tuned on them.

## Rule (fixed)
Each month-end t: an asset is UP if its close is above the mean of its last 10 month-end closes (including t). Each asset has an equal slot of 1/K of the portfolio; an UP asset's slot holds the asset, a DOWN asset's slot holds cash. Trade at the close of the next session. The comparator holds the same slots always (equal-weight hold, rebalanced monthly on the same dates).
- India assets (K=3): Nifty 50 (index), Nifty Midcap 100 (index), gold (GOLDBEES). No gilt leg: no gilt series has been found (C-169 note); not substituted.
- US assets (K=4): SPY, EFA (developed ex-US), IEF (7-10y Treasuries), GLD (gold).
- India legs: price indices and the gold ETF price, no dividends (equity dividends of about 1 to 1.5 points a year are missing from both arms, and cash earns its yield only when the trend arm is out, which favours the trend arm a little; stated, not corrected). US legs: Tiingo adjusted close (dividends reinvested), so the US numbers are total return.
- Amendment before the run (1 Dec 2026): the first US download from Nasdaq returned only ten years and no dividends, so it was replaced by Tiingo adjusted-close history from 2004 (workflow fetch-tiingo-tr, TIINGO_KEY already in the repo). Nothing had been run on the Nasdaq series.
- Cash: India 6% a year flat (C-74 convention; the liquid-fund NAV history is not stored); US FRED DGS3MO daily (carried forward).
- Costs: India 0.30% of traded value, US 0.10% of traded value, taken from cash; sensitivity line at double cost. No stop is modelled (C-159's 25% stop is expected to fire rarely; not tested here).
- Missing quote for an asset on a day: carry the last close, count the days.

## Controls and reported lines
Same-exposure static mix: each asset held at its own average invested fraction from the trend arm, rebalanced monthly, rest in cash. This shows whether any drawdown cut is more than just lower exposure.
Reported for each arm and each half: CAGR, volatility, maximum drawdown, Calmar (CAGR over drawdown), worst calendar year, average exposure, yearly turnover; by-year returns of trend minus hold.

## Window and halves
Common start: first session after the 12th month-end in which every asset in the set has a close (so the variants share a start). India from 2011 (series from 4 Jan 2010; no 2008 in this window), US from about Nov 2005 (GLD lists Nov 2004; includes 2008). Halves: India 2011 to 2018 and 2019 to the last stored session; US to 2015 and 2016 to the last stored session.

## Variants (pre-written, reported, not selected on)
V1 12-month average. V2 two assets only: equity plus gold (India: Nifty 50 + GOLDBEES, C-169 exactly; US: SPY + GLD). Family count: 3 rules x 2 markets = 6 runs, recorded.

## Bar (base rule, each market; a market passes if all hold)
1. Full-window maximum drawdown at most two thirds of the hold's.
2. CAGR no more than 2 points a year below the hold's.
3. Maximum drawdown below the hold's in both halves.
4. Full-window maximum drawdown below the same-exposure static mix's.
Verdict: PASS if both markets pass; "India only" or "US only" otherwise (unconfirmed); FAIL if neither. Variants never rescue a failed base.

## Not claimed
No excess-return claim: a trend filter is built to give up return for lower drawdown (C-176). Two asset sets, 15 to 21 years, a handful of drawdown episodes; the evidence is thin whatever the verdict. No re-run; any change of parameters is a new registered row and needs fresh data.

## Amendment 2 (1 Dec 2026, after run 1, before the India rerun): India base run VOID, India rerun on the spec's own series
Run 1 (docs/replay/TREND-LAYER-output-run1.txt) did one thing wrong in India: the stored Nifty Midcap 100 index has no rows for 2017 to March 2018 (the index store is also empty before Feb 2012 and ends 16 Oct 2025), so the loader carried the Dec 2016 close forward and the April 2018 resumption showed as a fake rise of about 45%. That inflated the hold in 2018 (+13.5%, real about 0%) and the India base and V1 results (492 carried quotes). They are VOID and are not used. The India V2 line (Nifty 50 + gold, no midcap) had no carried quotes but used the index store, which starts Feb 2012 and ends Oct 2025, so it is not used for the verdict either. US results are unaffected (no carried quotes, Tiingo series 2004 to 2026) and stand.
Rerun, India only, rule and bar unchanged: the legs are the spec's own instruments, NIFTYBEES (Nifty 50) and GOLDBEES, price only, both continuous from 4 Jan 2010 to the last stored session; re-denominations on 19 Dec 2019 (1 for 10 and 1 for 100) are removed by a splice (ratio below 0.35). Midcap leg dropped (no continuous series). K=2. Variants: V1 12-month only (V2 equals the base now). Window: first session after the 12th month-end, so about Jan 2011 to Dec 2026; halves 2011 to 2018 and 2019 onward. Family count: run 1 had 6 runs (2 void), plus 2 India reruns, plus the US 3: 8 valid runs counted. The verdict is read from the US run 1 numbers and the India rerun.

## Results (US run 1; India rerun after amendment 2; raw output docs/replay/TREND-LAYER-output.txt, run 1 incl. the void India lines in TREND-LAYER-output-run1.txt)
US (SPY, EFA, IEF, GLD, total return, Nov 2005 to 30 Nov 2026): hold CAGR 8.1%, max drawdown -30.2%; trend CAGR 6.3%, max drawdown -11.1%; same-exposure static CAGR 6.5%, drawdown -23.1%. Average exposure 71%, turnover 1.9x a year (hold 0.35x). All four bar conditions met: PASS. Much of the cut is 2008 (hold -15.7% / trend +4.1%); from 2016 on the cut is smaller (-19.7% to -10.4%) and the return cost is 2.8 points a year (9.2% / 6.4%). The trend arm trails the hold in 16 of 22 years. V1 12-month: CAGR 6.6%, drawdown -11.1%; V2 equity+gold: CAGR 8.4% vs 11.1%, drawdown -16.7% vs -33.1%.
India (NIFTYBEES + GOLDBEES, price only, Jan 2011 to 1 Dec 2026): hold CAGR 11.2%, max drawdown -21.5%; trend CAGR 8.6%, drawdown -18.6%; same-exposure static CAGR 9.8%, drawdown -15.5%. Conditions: (1) drawdown cut to two thirds: no (-18.6 vs -21.5); (2) CAGR within 2 points: no (-2.6); (3) lower drawdown in both halves: yes; (4) below the static mix: no. FAIL. V1 12-month: CAGR 9.8% vs 11.2%, drawdown -18.6% vs -21.5%, also short. The window has no 2008. Doubling costs lowers India trend CAGR to 7.9% (hold 11.1%).
Verdict: US only (unconfirmed). In the US a ten-month filter across four asset classes cut the worst fall by about two thirds for about two points a year, mostly in 2008 and 2022; in India's equity-and-gold version the hold's worst fall was the Covid crash (24 Feb to 23 Mar 2020, -21.5%), which the filter largely sidestepped, but the trend arm then took its own worst fall in Jan to Mar 2026 (-18.6%, when gold swung 7 to 10% a day), so the worst drawdown fell by only three points while 2.6 points a year were given up. No book is built (C-169 stays parked), nothing is adopted; the owner's call at a monthly read. Limits: 5 to 6 drawdown episodes per market, India has no 2008 and no gilt leg, US costs are 0.10% of traded value, India equity dividends are missing from the India hold, cash earns its yield only when the trend arm is out (India 6% flat).
