# LOWVOL: does a low-volatility sleeve add something the momentum books lack? India primary, US information only. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Source of the idea (not evidence): a research run of 6 Dec 2026 on untested strategies; the factor is documented in Frazzini and Pedersen (Betting Against Beta), NSE's Nifty100 Low Volatility 30 index (live since July 2016) and mixed Indian studies (some find the opposite, e.g. high-volatility stocks winning in BSE 500, 2000 to 2013). Desk reason: every live book except the trend layer is long equity risk and mostly momentum; a low-turnover, low-beta sleeve is the one factor not yet tested.

## Data and universe
Shared harness (scripts/lib/study-harness.mjs): India bhav 2010 to 2026 split- and bonus-adjusted; US store from Oct 2016, survivors only. Liquid: 20-session average traded value >= Rs 2 crore and raw price >= Rs 20 (US $2M and $5). At each rebalance take the 150 most liquid by that average (the "pool"); skip the date if fewer than 100 are liquid.

## Rule (one run, no tuning)
- Rebalance on the last session of March, June, September and December, first date 31 Mar 2012 (India) / 29 Dec 2017 (US, needs 252 sessions), last complete quarter-end 30 Sep 2026. Fill at the close of the next session. Hold to the next fill.
- LOWVOL: volatility = standard deviation of daily simple returns of adjusted closes over the last 252 sessions (at least 240 valid closes). Hold the 30 lowest-volatility names in the pool. Weights proportional to 1 / volatility, capped at 5% each (excess spread over uncapped names, repeated until none exceeds the cap). Long only, no stop.
- Comparators, same pool, same dates, same cost model: EW150 (equal weight all pool names; the plain universe) and MOM30 (equal weight the 30 highest 252-minus-21-session returns; a proxy for the momentum books, not the live sleeve).
- Daily path: shares fixed between fills; a missing close carries the last valid close.
- Cost: 0.65% India (0.20% US) per side on the traded weight at each fill (sum of absolute weight changes after drift; the first fill buys 100%); equivalent to 1.3% (0.4%) per round trip.

## Reported
CAGR, volatility, Sharpe (daily returns, zero risk-free), maximum drawdown, average one-way turnover per rebalance, correlation of daily returns LOWVOL against MOM30 and against EW150, calendar-year return and excess over EW150; halves 2012 to 2018 and 2019 to 2026 (US: 2018 to 2021 and 2022 to 2026). Nifty 500 CAGR over the same dates for information.

## Bar (India; all must hold)
1. Sharpe(LOWVOL) > Sharpe(EW150) in both halves.
2. Maximum drawdown(LOWVOL) smaller than EW150's over the whole period.
3. Daily-return correlation LOWVOL vs MOM30 below 0.6.
4. After-cost CAGR(LOWVOL) at most 1.0 point below EW150.
US: information only (survivors-only store flatters every long-only rule); no pass or fail.

## Pass means
A candidate for a registered paper book (quarterly review, no stop, C-159 kill line against the comparator EW150). Nothing is built from this run.

## Not tested
Quality filter (ROE, debt) variant (filings from 2019 only; a second look would need its own registration); NSE's own Nifty100 Low Volatility 30 series is not in the store, so no replication check; leverage or long-short BAB. One run; family of 1 (India) plus 1 information run.
