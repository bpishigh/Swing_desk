# COMBO-2: combinations of technical and lighter fundamental traits, India, scoring from mid-2019. Registered 15 Dec 2026, before the run
Owner: "go" on option 1 after C-290 (discovery window too short because the growth parts need 8 quarters of filings). Paper only; not advice. One run.

## What changes from COMBO-WINNERS (C-290)
Fundamental traits that need at most 5 quarters of filings, so scoring starts with the Jun 2019 start month (filings parsed from the Mar 2018 quarter):
- val: earnings yield on the last four quarters (positive earnings only), as in C-288.
- qrev: revenue growth of the latest quarter against the same quarter a year earlier (non-financial companies; positive base).
- qpbt: profit-before-tax growth of the latest quarter against the same quarter a year earlier (positive base).
Both quarter figures must be on the same basis with no basis break in the five quarters. Quality, dilution and the 8-quarter growth measures are dropped (they cannot be scored before mid-2020). Technical traits unchanged: trend, momentum 12-1, 52-week-high proximity, industry momentum, low volatility. Eight traits; a trait is ON at percentile 67 or more among that month's stocks that have it. Rules: 8 + 28 + 56 = 92 (singles, pairs, triples). A missing trait never fires.

## Data and population
Same point-in-time table and costs as C-290. Population per month: all five technical traits present and at least two of the three fundamental traits; months with fewer than 60 such stocks are dropped. Winner = top 10% by 12-month forward return (chance 10%). Fill at the next open. Starts Jun 2019 to Sep 2025.

## Split
Discovery starts: Jun 2019 to Jun 2021 (D1 = Jun 2019 to Feb 2020, before the crash; D2 = Mar 2020 to Jun 2021). Embargo: Jul 2021 to Jun 2022 dropped. Validation starts: Jul 2022 to Sep 2025.

## Selection and bar
As C-290: at least 300 fired stock-months in discovery; the five highest by discovery lift with lift at least 1.5. Bar per kept rule, all five: (1) validation lift at least 1.3 with 300 or more fired; (2) lift above 1.0 in at least 3 of the 4 validation start years; (3) equal-weight basket of fired names held 12 months beats the equal-weight universe after a 1.3% round trip, mean above 0 and positive in at least 3 of 4 years; (4) lift at least the best single trait inside it plus 0.1; (5) lift above 1.0 in both D1 and D2 with at least 100 fired stock-months in each (so it is not only the 2020 rebound).

## Disclosure of what is not clean
The validation months are the same months used in C-290, and its in-sample swapped-split table already showed that trend plus value style rules scored 1.7 to 1.9 there. Selection here is mechanical on the new discovery window only, but a pass would be consistent with that earlier look, not independent of it. The new, unseen information is the Jun 2019 to Aug 2020 fundamentals. Any pass would go to a forward paper book, not to a real decision. Monthly starts overlap (about 6 independent years); survivors-only for delisted names.

## Reported, no bar
Winners' common traits by period; ten best pairs and ten best rules in discovery next to validation; same for the 100%-rise outcome; ten largest winners of each January start with their traits.

## Result (15 Dec 2026), registered as C-291
One run, `node scripts/combo2-study.mjs --pre --from=2019-05-01`. Output: docs/replay/COMBO-2-output.txt. No amendments. 68 start months (Jul 2019 to Sep 2025, about 226 stocks a month); discovery 17 months (Jul 2019 to Jun 2021), validation 39, embargo 12 dropped. 21 of 92 rules had 300 or more fired stock-months in discovery; five kept.
Verdict: FAIL, no kept rule passes all five conditions.
- Four rules (trend+momentum, momentum+industry, trend+industry, trend+52-week-high) are the technical core; validation lifts 1.15 to 1.29, none above the 1.3 bar, none beats its own best single trait, and they lose in 2024 to 2025.
- Momentum + latest-quarter profit growth (T:mom + F:qpbt) came closest: discovery lift 1.59 (n 303), validation lift 1.43 (n 1,593), above 1 in all four validation years (1.83, 1.50, 1.42, 1.23), basket net excess +8.7% (2022 +16.9%, 2023 +18.3%, 2024 +2.9%, 2025 -1.6%), beats its best single trait (1.26) by more than 0.1. It passes conditions 1 to 4 and fails condition 5 only: the pre-crash discovery months (D1) fired just 17 stock-months (lift 1.23), below the 100 needed, so the rule cannot be shown to work outside the 2020 rebound (D2 lift 1.61, n 286). The failure is thin data in D1, stated as such.
Reported, no bar: winners in validation are over-represented on earnings yield, revenue growth and profit growth (about 40% against 29 to 31% of all stocks) and under-represented on low volatility (25.5% against 41.6%); discovery shows the same on low volatility and on trend and momentum. Growth pair (qrev + qpbt) validation lift 1.56, discovery 1.22; swapped split: earnings yield + revenue growth + profit growth lift 2.00 in validation, 1.87 in discovery (n 66); momentum + industry + value 2.00 / 2.51 (n 45). The validation window was seen in C-290, so these are consistent with that look, not independent of it.
Reading: the recurring combination is price momentum plus current profit growth (and earnings-cheap), but the strength fades in 2024 to 2025 and the pre-COVID evidence is too thin to pass. Not a book. Next evidence: forward paper or an older India history.
