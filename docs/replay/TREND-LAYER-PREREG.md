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
