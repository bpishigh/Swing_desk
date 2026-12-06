# EPIVOT2: the earnings episodic pivot again, with a wider catalyst source. India only. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Owner request 6 Dec 2026 ("run these two first"). C-282 (EPIVOT) failed its bar on sample size only (48 trades against 150), because the results-filing as-of dates in data/india/filings give almost no signals before 2021. This run changes ONE thing: the catalyst source. Every other rule, cost, exit, half split and bar is exactly as in docs/replay/EPIVOT-PREREG.md.

## Change
A result counts as the catalyst if its date is within the 3 sessions up to and including the signal day, where the date comes from EITHER source: (a) the as-of filing dates used in C-282, or (b) the NSE financial-results board-meeting dates in data/india/results-dates.json (about 500 symbols, from 2019-10). Signals start 2019-10-01 (the first board-meeting date).

## Disclosure
This is a second look at the same rule family on a widened sample, not an independent sample: the 48 C-282 trades are a subset of what this run can show. The rule is not changed and no variant is added, so the family count stays at 2 (variants A and B) for this rule, now judged twice; a pass is read with that in mind (n >= 150 and every condition of the original bar, and in addition the second half must itself have n >= 50). Variant A and B both reported. One run. US not rerun (no earnings dates in the store).
## Pass means
A candidate for a portfolio-level replay (sizing, capital limit, overlapping trades), not for a book.
