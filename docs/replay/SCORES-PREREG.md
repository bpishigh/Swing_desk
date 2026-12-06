# SCORES: a technical score and a fundamental score for each stock, India. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Owner request, 6 Dec 2026: "scoring by technical and by fundamental basis". This is the first, price-and-filings-only step toward SCOPE packages 34 and 35 (composite scorer). Nothing is built into the desk from this run; a display of the scores follows only if the test shows they carry information.

## Universe and dates
- Each month, the first session t of the month from 2021-01 to 2026-10 (the filings data supports 90% coverage from about 2021, as in the Batch A replay): the 500 most liquid names of the harness (same eligible() as the Batch A books; listed companies only).
- Prices: split- and bonus-adjusted closes (harness path of scripts/replay-batch-a.mjs). Company figures: the point-in-time table of src/engine/fundamentals-asof.ts (original filings, as broadcast), rebuilt at t.
- Forward return: from the close of session t+1 to the close of the first session of the next month plus one (one month later), equal-weighted within a group. No fills at the open (adjusted opens are not stored): disclosed.

## The two scores
Each part is the percentile rank (0 to 1, higher is better) among that month's names that have it; a score is the plain mean of the parts a name has; no weights, no tuning.
**Technical** (needs 252 sessions of price history; at least 4 of 5 parts):
- T1 trend: close / 200-session average of closes - 1.
- T2 momentum: close[t-21] / close[t-252] - 1 (12 months, skipping the last month).
- T3 high proximity: close / highest close of the last 252 sessions.
- T4 industry momentum: mean 126-session return of the name's other industry peers in the 500 (industry from data/india/segments.json; at least 5 peers).
- T5 low volatility: minus the standard deviation of daily returns over 252 sessions.
**Fundamental** (at least 3 of 5 parts; financials get the parts they have):
- F1 quality: the qualityRanked score of src/engine/batch-a.ts (operating margin within industry, margin stability, interest cover, 3-year revenue CAGR; non-financials only).
- F2 value: earnings yield (positive TTM profit only).
- F3 revenue growth: TTM revenue growth.
- F4 profit growth: TTM pre-exceptional PBT growth.
- F5 low dilution: minus (shares / shares one year ago, rolled for splits, minus 1); skipped when the share count is flagged.
**Combined** = mean of the technical and fundamental scores, for names that have both.
**Benchmarks** (information, same test): S1 = T3 alone (52-week-high proximity); S2 = T2 alone (momentum).

## Test (one run, no tuning)
For each of T, F, C (and S1, S2): each month sort the scored names into five equal groups (Q5 = highest score). Report mean monthly forward return of Q1 to Q5 and of the scored-universe equal-weight average (EW). Long-only cost: the Q5 holding turns over monthly; cost each month = (share of Q5 names that were not in last month's Q5) x 1.3%; the first month is 100% new.

## Bar (all must hold; per score; family of 3 primary scores T, F, C)
1. Q5 minus EW, net of cost, mean monthly > 0 with t > 2 (t over months).
2. Q5 minus Q1 gross spread, mean monthly > 0 with t > 2.
3. Monotone: Q1 < Q2 < Q3 < Q4 < Q5 in at least 3 of the 4 steps (mean returns).
4. Q5 minus EW net > 0 in both halves (signals before 2024-01 and from 2024-01).
5. Q5 minus EW net > 0 excluding the best 2 months.
For C only, additionally: its Q5 net excess exceeds that of T, of F and of S1 (the best single input is the thing to beat).

## Reported
Months, scored names per month (coverage) for each score, quintile returns, Q5 excess gross and net, turnover, hit rate (months Q5 beats EW), halves, ex best 2, the correlation between the T and F scores (mean monthly Spearman), and the overlap of the T and F Q5 groups.

## Pass means
A score may be shown on the desk as an information column with its measured decile record next to it, and (for C) a registered paper book on its top names. Fail means the score is not shown as a ranking claim; the parts stay as they are.

## Not tested
US (needs a separate run; survivors-only data); a long price-only history before 2021 (technical score only); other horizons (one month only); sector-neutral versions; weighting parts; the SEC-based fundamental figures; shorting Q1. One run per score; family of 3 primary scores.

## Known limits
Filings may be missing for companies delisted since (survivorship); prices 2021 to 2026 were seen in other tests (no clean holdout); equal weights mean small names count as much as large ones within a quintile; the industry grouping is today's.

## Results (one run; docs/replay/SCORES-output.txt)
70 monthly signals, Jan 2021 to Oct 2026, about 450 eligible names a month; technical score scores about 455 names, fundamental and combined about 308 (the fundamental parts need filings, financials mostly drop out).
All three primary scores rank stocks in the right order: Q1 to Q5 monthly returns rise almost step by step and the Q5 minus Q1 spread is positive (technical +1.39% a month, t 3.3; fundamental +0.88%, t 2.2; combined +1.76%, t 3.8). The technical and fundamental scores are nearly uncorrelated (mean monthly Spearman 0.10; top-quintile overlap 19.9% against 20% by chance).
The tradable long-only read fails: Q5 minus the equal-weight universe, net of cost at 1.3% on the names that change each month (turnover 39%, 26% and 34% a month): technical +0.12% a month (t 0.5), fundamental +0.10% (t 0.4), combined +0.35% (t 1.3, about 4.2% a year, both halves positive, ex best 2 months +0.14%).
Bar: condition 1 (net excess t > 2) fails for all three; technical also fails conditions 4 and 5, fundamental condition 5. Combined passes conditions 2 to 5 and beats technical, fundamental and the 52-week-high rank alone (which is negative net: -0.49% a month, t -2.5, turnover 58%). Verdicts: T FAIL, F FAIL, C FAIL (condition 1 only).
Information, not part of the registered comparison: momentum alone (S2, 12-1 months) does about as well as the combined score (+0.42% a month net, t 1.5, Q5 minus Q1 +1.70%, t 3.5). The combined score does not clearly add to momentum on this sample.

## Disclosure
- One month is the only horizon run. The cost bites hard at monthly turnover; lower-turnover versions (quarterly review, a keep band) were not tested and would be a new registration. They are not implied to pass.
- Prices 2021 to 2026 were seen in other tests; filings may be missing for delisted companies; the industry grouping is today's.
- The first signal date was the first session in the file (1 Jan 2021 per the date list); no effect on the result seen.
