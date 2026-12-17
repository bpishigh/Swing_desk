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

## Result (17 Dec 2026), registered as C-293
One run, `node scripts/earnmom-study.mjs --pre`. Output: docs/replay/EARNMOM-output.txt. No amendments. 99 start months (Jul 2018 to Sep 2026); CAR available from Jul 2018, quality only from Feb 2022 (the quality part needs balance-sheet and share history that the table fills in later), so QMOM has 5 start years. CAR alone was read inside the same pool as the nested controls (stocks with both a reaction and a momentum figure), as the registration's "inside the CAR pool" implies.
Verdict at 6 months: CARMOM PASS; CAR FAIL; QMOM FAIL.
- CARMOM (top third on market-adjusted 3-day reaction to the latest results AND top third on 12-1 momentum, about 46 names of a 356 pool): gross +4.7%, net +3.4% over the equal-weight line (year-clustered t 2.08, 6 of 9 start years positive: 2018 -2.1, 2019 +6.6, 2020 +8.5, 2021 +7.1, 2022 -1.5, 2023 +7.8, 2024 +0.2, 2025 -2.5, 2026 +4.7). Halves +5.3% before Jul 2022 and +1.5% after; ex best year +2.5%. Beats CAR alone by 2.9 points and momentum inside the same pool by 1.8 points (6 of 9 years each). 12 months (information): net +7.0%, t 2.48, 6 of 8 years positive. 3 months: net +0.9%, t 0.98.
- CAR alone: 6-month net +0.6%, t 1.14, halves +1.5% and -0.4%. The reaction by itself is not enough.
- MOM alone: 6-month net +1.5% (t 0.94); momentum inside the CAR pool +1.7%. So the pass comes from the overlap, not from momentum.
- QMOM: net -1.4%; quality alone -4.0% (5 start years, Feb 2022 on, a window in which low-quality names led); momentum inside the quality pool +0.6%. FAIL; the window is too short to say more.
Cautions, stated with the verdict: three ideas were tested, so one passing at t 2.08 on 9 start-year clusters is weak after allowing for that (one-sided p about 0.035 before, about 0.1 after a three-way correction); the benefit shrinks from +5.3% to +1.5% between the halves; 2025 was negative; start months overlap; survivors-only; the benchmark is the equal-weight top-500 line, not the Nifty 500; the reaction window uses the filing timestamp, which can trail the board announcement. A pass is a candidate for a forward paper book, not a decision.
