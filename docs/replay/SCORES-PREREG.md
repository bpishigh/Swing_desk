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
