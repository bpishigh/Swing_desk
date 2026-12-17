# EARNMOM: earnings-reaction momentum and quality momentum, India backtest. Registered 17 Dec 2026, before the run
Owner: "backtest them first" (17 Dec 2026), after the 16 Dec list of untested neighbours of momentum plus profit growth. Paper only; not advice. One run. Three ideas are tested; the buyback run-in (C-278) already has its test and needs a feed, and ownership accumulation has no data stored yet (shareholding lists start about Sep 2021 and are not in the repo), so neither is run here.

## Ideas (rules fixed now, no search, no tuning)
- CAR: top third of the pool on the market-adjusted 3-day reaction to the latest results.
- CARMOM: top third on CAR and top third on 12-1 momentum.
- QMOM: top third on quality (the C-288 quality part) and top third on 12-1 momentum.
Controls: MOM (top third on momentum, whole scored population), MOMC (momentum top third inside the CAR pool, to isolate what CAR adds), QUAL (quality top third), MOMQ (momentum top third inside the quality pool).

## Definitions
- Start: first session of each month, features at that close, fill at the next open, hold H months (primary 6; 3 and 12 reported), exit at the open after the H-th next month start. Staggered monthly baskets, equal weight.
- CAR3: for the latest results announced by the start date (first non-revision filing date of the latest result set, from the filings store), the sum of the stock's daily returns on the sessions announcement day minus 1, day, day plus 1, each less the equal-weight mean daily return of all stored stocks that session. Used only when the window ended before the start session and the announcement is at most 63 sessions old; otherwise the stock has no CAR that month.
- Momentum: close 21 sessions ago over close 252 sessions ago, less one. Quality: the same `qualityRanked` part as C-288 (needs filings; so QMOM starts about Sep 2019).
- Percentiles are taken inside each strategy's own pool, so a combination takes the top third of a pool that has both figures. Minimum pool 50 stocks and minimum basket 5 stocks, or the month is skipped.
- Population: top 500 by liquidity, house floors, prices adjusted as in SCORES-LONG; starts from Jul 2018 (first results filings are parsed from Mar 2018) to the last month with a full horizon.
- Net excess = basket mean return minus the equal-weight mean of all top-500 stocks that month, minus 1.3% round trip on the whole basket (every position is bought and sold once per hold).

## Bar (primary 6 months; all must hold; year-clustered t over start years)
1. Mean net excess above 0, positive in at least two thirds of start years, year-clustered t above 1.65.
2. Positive in both halves (start before 1 Jul 2022 and from then on).
3. Positive with the best start year removed.
4. (CARMOM, QMOM) Beats its two nested controls on the same start months: CARMOM against max(CAR, MOMC) and QMOM against max(QUAL, MOMQ), mean difference above 0 and positive in more than half of the start years.
A pass is a candidate for a forward paper book only.

## Reported, no bar
3 and 12 month horizons; net excess by start year; basket size; the controls' own results; CAR deciles' mean reaction.

## Known limits (stated now)
Survivors-only for delisted names; start months overlap (about 7 independent years); the announcement date comes from the filing timestamp and can trail the board announcement, so some reaction is already in price (it only weakens the signal); 2020 dominates several windows. Expected on past evidence: little passes. Not run on US data (survivor-only prices from Oct 2016).
