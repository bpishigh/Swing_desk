# SCORES-LONG: the technical and fundamental scores over longer holding periods, and where the biggest winners ranked at the start. India. Registered 14 Dec 2026, before the run
Paper only; not financial advice. Owner request, 14 Dec 2026: rank stocks on technical and fundamental parameters, let the investment horizon vary, look at which stocks grew the most and how they would have been scored years earlier, and build a strategy from that. C-288 (monthly holding) ranked stocks correctly but failed the cost bar at 26 to 39% monthly turnover. This run holds longer, which cuts the cost per year. It is the long-horizon version of the same scores, not a refit.

## What is fixed (no refitting, so there is nothing to overfit)
- The technical score, fundamental score and combined score are exactly those of docs/replay/SCORES-PREREG.md (equal-weight mean of percentile ranks; same parts, same minimum parts). The benchmark scores S1 (52-week-high proximity) and S2 (12-1 momentum) are as before.
- Universe, eligibility, point-in-time company figures and split-adjusted closes: as C-288 (scripts/scores-study.mjs). The price history is extended back with the pre-2020 files, so the technical score can start in Jan 2012. The fundamental score exists only from the first month with broad filings (about Oct 2019, from data/india/filings-coverage.json); before that it is unscored, so the fundamental and combined tests start there.
- Forward return: from the close of session t+1 to the close of the first session of the month H months later plus one, H in {3, 6, 12, 24}. Signals on the first session of every month; every start month is its own staggered book. Equal weight within a group. Cost: share of the top-quintile names that were not in the same book's previous top quintile (previous start H months earlier) times 1.3%, per period; first period 100%.

## Primary reading (declared before the run, to keep the family small)
Primary horizon H = 12 months; primary scores T, F, C (family of 3). H = 3, 6 and 24 are information only and do not decide a verdict. Observations are staggered and overlap, so the t-statistic is clustered by start year (mean per start year, then t across years). The number of independent years is about 14 for the technical score and about 6 for the fundamental and combined scores, so a high t is not expected for F and C; the bar below is written for that.

## Bar (primary horizon; all must hold; per score)
1. Mean 12-month net excess (top quintile minus the equal-weight scored universe, after cost) > 0, positive in at least two thirds of start years, and year-clustered t > 1.65.
2. Q5 minus Q1 gross 12-month spread > 0 with year-clustered t > 1.65.
3. Quintile means rise in at least 3 of 4 steps (Q1 to Q5).
4. Both halves of the start years positive: T split 2012 to 2018 and 2019 to 2025; F and C split 2019 to 2022 and 2023 to 2025.
5. Mean net excess stays > 0 with the best start year removed.
For C only: its mean net excess exceeds that of T, of F, and of S2 (momentum alone) over the same start months (C and F are compared to T and S2 on the 2019-10 onward months only).

## Winner anatomy (descriptive; nothing is tuned on it)
Winners = the top 10% of scored names by 12-month forward return at each start month. Report: the share of winners that were in the top quintile of T, of F, of C and of S2 at the start (20% would be chance); the mean start percentile of winners on each part (T1 to T5, F1 to F5); and, for the start months of each January 2013 to 2025, the 10 largest 12-month winners with their score percentiles at the start (so the reader can see who the scores would have picked). Repeat the share and the mean percentile for 36-month winners (top 5% by 36-month return) as information.

## Pass means
A score with a passing 12-month record becomes a candidate for a registered paper book: annual review, top quintile by score, equal weight, a keep band to cut turnover (the keep band would be registered then, not tuned here). A failed score is shown on the desk only as information with this record beside it.

## Not tested
US; sector-neutral versions; weighting or dropping parts after seeing which parts the winners had; keep-band books; shorting; the pre-2012 history. Those need a new registration. One run; family of 3 primary scores.

## Known limits
Prices 2012 to 2026 include periods seen in other tests (no clean holdout); the 2020 crash and rebound dominates the fundamental sample and decides several years; filings may be missing for delisted companies (survivor tilt); the industry grouping is today's; staggered starts overlap, so the effective sample is the number of years, not months.

## Result (14 Dec 2026), registered as C-289

Run once, `node scripts/scores-long-study.mjs --pre`. Output: docs/replay/SCORES-LONG-output.txt.

Disclosure: the first full run crashed at the very end, in the C-versus-others comparison, because I called `common('C12','S2')` where the key is `S212`. It was a keying typo in code that runs after every number is computed, not a data-dependent change. I fixed the key and ran the same script again; no rule, score or sample changed. The first run's printed numbers match the rerun.

12-month horizon, long-only top quintile vs equal-weight, net of 1.3% on changed names:
- T technical (14 start years): +4.6% net, year t 2.21, but only 64.3% of years positive (bar needs 66.7%). Conditions 2 to 5 pass. FAIL on condition 1 by one year in fourteen.
- F fundamental (6 years): -0.9%, FAIL on all five.
- C combined (6 years): +2.2%, year t 0.00, 2020 start -24.5%. FAIL. It does not beat T, F or S2.
- Controls: 52-week-high alone +4.1% (78.6% of years positive, t 2.75); momentum alone +4.4% (t 1.97). Neither is beaten by T.
- Other horizons: T is positive net at 3, 6 and 24 months (+1.2%, +2.9%, +5.4%); F is flat or negative at every horizon.

Winner anatomy (top 10% of 12-month returns): 23.5% of winners were in the top technical quintile at the start (20% is chance), 24.1% in the top fundamental quintile, 25.3% combined, 29.3% for momentum alone. Winners are mostly not visible in advance by either score.

Verdict: FAIL for T, F and C. No strategy registered from this.
