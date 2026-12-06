# EPIVOT2: the earnings episodic pivot again, with a wider catalyst source. India only. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Owner request 6 Dec 2026 ("run these two first"). C-282 (EPIVOT) failed its bar on sample size only (48 trades against 150), because the results-filing as-of dates in data/india/filings give almost no signals before 2021. This run changes ONE thing: the catalyst source. Every other rule, cost, exit, half split and bar is exactly as in docs/replay/EPIVOT-PREREG.md.

## Change
A result counts as the catalyst if its date is within the 3 sessions up to and including the signal day, where the date comes from EITHER source: (a) the as-of filing dates used in C-282, or (b) the NSE financial-results board-meeting dates in data/india/results-dates.json (about 500 symbols, from 2019-10). Signals start 2019-10-01 (the first board-meeting date).

## Disclosure
This is a second look at the same rule family on a widened sample, not an independent sample: the 48 C-282 trades are a subset of what this run can show. The rule is not changed and no variant is added, so the family count stays at 2 (variants A and B) for this rule, now judged twice; a pass is read with that in mind (n >= 150 and every condition of the original bar, and in addition the second half must itself have n >= 50). Variant A and B both reported. One run. US not rerun (no earnings dates in the store).
## Pass means
A candidate for a portfolio-level replay (sizing, capital limit, overlapping trades), not for a book.

## Results (one run; docs/replay/EPIVOT2-output.txt)
Identical to C-282: 48 signals (9 before 2023, 39 from 2023), variant A mean net +3.14%, variant B +5.01%, same profit factors and years. Adding the NSE board-meeting dates (about 500 mostly large-cap names, 2019-10 on) produced no new signal at all. Bar: both variants FAIL on sample size (n 48 against 150; 9 against 50 in the first half); every other condition is met on the same small sample as before.
## Disclosure and verdict
- The catalyst source was not the binding constraint. The sample is limited by the combination of a 10% gap, 3x volume, a neglected stock, an upper-half close and a rising market on a liquid name; large caps rarely gap 10% and the small caps that do are the names with filings dates only from about 2021. Forward logging would add about one to two signals a month, so 150 signals would take years.
- Verdict: not testable to the registered bar with the data held; the idea is parked, not rejected. The positive point estimates stay unverified (median trade -1.4% to -1.9%, mean carried by a few winners). No book, no further run on this rule.
