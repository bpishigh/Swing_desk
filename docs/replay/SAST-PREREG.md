# SAST: do takeover-threshold filings (large holders building stakes) find stocks that go on to win? — registered 1 Dec 2026, before the run
Data: SAST Regulation 29 filings from NSE, market-wide, 2016-01 to 2026-11 (data/india/sast; 50,537 filings, loaded 1 Dec 2026). Signals use only filings broadcast on or before the month-end. Includes names that later delisted where the symbol matches the price history. Paper only; not financial advice. Follows INSIDER (promoter / insider buying: failed bar and holdout) and uses the same outcome code and bar.
## Events (month-end states over the trailing 90 days; family of 4, fixed)
- S1 outside holder building a stake: non-promoter acquirer (promoterType N), acquisition by open market, shares acquired >= 1% of the company.
- S2 new 5% holder: Reg 29(1) filing (crossing 5%) by a non-promoter acquirer, acquisition by open market.
- S3 promoter creeping up through the market: promoter acquirer, acquisition by open market, shares acquired >= 0.5%.
- S4 promoter selling (negative side): promoter, sale or disposal by open market, shares sold >= 1%.
## Universe, outcomes, samples
Liquid at Rs 2 crore average daily traded value, raw price >= Rs 20 on the month-end. Outcomes: A 12-month excess over the same-month liquid median (stocks with no price from session +150 onward are left out, which understates losers); C top-quintile share; 3x within 756 sessions where complete. Discovery month-ends 2016-06 to 2020-12; validation 2021-01 to the last month with a 252-session outcome (about 2025-10). One run.
## Bar (S1-S3, both halves)
n >= 300 stock-months per half; median excess >= +5 points; top-quintile share >= 26%; ex-top-5% mean excess > 0; positive median in at least 6 of 10 entry years (2016-2025, years with >= 20 events). S4 read-only: pass as a sell-side warning if median excess <= -3 points in both halves. A pass of S1-S3 goes to a registered holdout check on 2025-11 onward as outcomes mature and then, if it holds, a paper book; the high base rate of the 2020-21 wave means the by-year line is read first.

## Results (one run; the first launch stopped on a duplicate variable name before any output, fixed, then run once; raw output docs/replay/SAST-output.txt)
50,537 filings, 99.9% matched to price history; 95,488 liquid stock-months. Median 12-month excess (discovery / validation), n:
- S1 outside holder building a stake: -1.9% / +1.8% (592 / 899); top-quintile share 17.6% / 19.2%; positive in 4 of 10 years.
- S2 new 5% holder (Reg 29(1)): -0.1% / 0.0% (1,026 / 1,414); top-quintile 18.1% / 17.6%; 4 of 10 years.
- S3 promoter creeping up in the market: +7.5% / 0.0% (333 / 397); top-quintile 29.4% / 22.2%; 5 of 10 years (2020 +50.7%, 2024 -13.7%). Same shape as the earlier insider result: the edge sits in 2016 and 2019-21 and is gone in the second half.
- S4 promoter selling: -1.7% / -3.3% (468 / 816); top-quintile 22.0% / 19.6%. Weakly negative in validation only; fails the sell-side bar (-3 in both halves).
Verdict: S1-S3 FAIL, S4 fails. Large holders crossing thresholds do not predict outperformance, and the promoter-buying result repeats. Closes takeover filings. Data stays in data/india/sast (nightly job pit-nightly does not refresh it; run backfill-sast for the current month if a later idea needs it).
