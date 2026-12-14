# COMBO-WINNERS: which combination of technical and fundamental traits did the top performers share? Registered 14 Dec 2026, before the run
Owner: "6 years should be enough to see which stocks were the top performers and what they have in common, probably a combination of rules." Paper only; not advice. One run.

## Why this is not a re-test
C-264 looked at single entry factors on trades from our own strategies; C-266 tested earnings acceleration alone; C-288/C-289 scored stocks with fixed rank averages. None searched combinations of the ten score parts against the winners of the whole liquid universe, with a clean holdout in time. This one does. The 2019 to 2026 prices have been seen in other tests (no clean holdout of data, only a clean holdout of the rule choice).

## Data
Same point-in-time table as SCORES-LONG (scripts/scores-long-study.mjs): India top-500 by liquidity, house liquidity floor, monthly start (first session of the month), fill at the next open, 12-month forward window. Fundamentals exist only from Oct 2019, so starts run Oct 2019 to Sep 2025 (outcomes to Sep 2026): 72 start months.

## Traits (ten, each as a percentile among that month's scored stocks; a trait is ON when its percentile is at least 67)
Technical: trend (price over 200-day mean), momentum (12-1), 52-week-high proximity, industry 6-month momentum, low volatility. Fundamental: quality, value (earnings yield, positive earnings only), revenue growth, profit growth, low dilution. Exactly the parts used in C-288.

## Winner
Top 10% of the month's stocks by 12-month forward return (chance = 10%). Secondary, information only: a rise of 100% or more.

## Rules searched
Every single trait, every pair and every triple: 10 + 45 + 120 = 175 rules. A rule fires when all its traits are ON. Population per month = stocks scored on all ten parts.

## Split in time, with an embargo
Discovery starts: Oct 2019 to Jun 2021 (21 months; outcomes end by Jun 2022). Validation starts: Jul 2022 to Sep 2025 (39 months). Starts between are dropped so no discovery outcome window overlaps validation.

## Selection (discovery only)
A rule needs at least 300 fired stock-months in discovery. Rank by discovery lift = P(winner | rule fires) / P(winner). Keep the five highest with lift at least 1.5. Nothing else is chosen; no thresholds are changed after seeing results.

## Pass bar (validation, per kept rule, all four)
1. Validation lift at least 1.3 with at least 300 fired stock-months.
2. Lift above 1.0 in at least 3 of the 4 start years 2022 to 2025.
3. A long-only equal-weight basket of the fired names each month, held 12 months, beats the equal-weight universe by more than 0 after a 1.3% round-trip cost (mean over start months), positive in at least 3 of 4 start years.
4. The rule does not lose to its own best single trait inside it (lift of the rule at least that trait's validation lift plus 0.1), so a combination has to add something.
A rule that passes all four is a candidate for a registered paper book, not a book yet.

## Reported, no bar
Winners' common traits in each period: for every trait, share of winners with it ON against share of all stocks with it ON; the ten best pairs in discovery next to their validation lift; the swapped split (discover on validation, check on discovery) as information only; the same table for the 100%-rise outcome; the ten largest winners of each start year with which traits were ON.

## Known limits (stated now)
Monthly starts overlap, so 72 months are about 6 independent years, and the discovery half is dominated by the 2020 crash and rebound. Survivor-only for delisted names. 175 rules are searched, so a lone discovery winner proves nothing; only the holdout counts. Expected outcome on past evidence: little or nothing passes.

## Amendment 1 (14 Dec 2026, before any outcome was read)
A first launch stopped before the analysis for two reasons, neither involving a return. (a) It was started without `--pre`, so the technical parts (252 sessions of history) did not exist before 2021; the run is repeated with `--pre`, as SCORES-LONG was. (b) A coverage count (stock counts only) showed that requiring all ten parts leaves fewer than 60 stocks a month until 2023, because revenue, profit growth and dilution each need several quarters of filings. Population is therefore changed to: all five technical parts present and at least three of the five fundamental parts (the same minimum the C-288 fundamental score uses). A rule needing a trait that is missing for a stock simply does not fire for it. Everything else (traits, 175 rules, split, selection, bar) is unchanged. The months with fewer than 60 stocks are still dropped.
