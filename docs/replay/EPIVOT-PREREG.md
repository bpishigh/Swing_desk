# EPIVOT: does an earnings episodic pivot (big gap on heavy volume after results, held for weeks) leave an edge after costs? India primary, US information only. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Source of the idea (not evidence): Kristjan Kullamägi (Qullamaggie) and Pradeep Bonde's "episodic pivot": a catalyst (earnings), a gap of at least 10%, very heavy volume, a neglected stock, then a trend hold on the 10- or 20-day average. His record is self-reported and unaudited; his win rate is about 25 to 40%, so the result depends on a few large winners. This is not the SHORTHZ/GAPFILL gap test: those held for hours or a few days and the 0.4% to 1.3% cost swamped the move; here the hold is weeks and entry is at the signal day's close, never the opening print.

## Data
Shared harness (adjusted closes and opens). India raw rows from the bhav files (high, low, close, volume). Results dates: the as-of filing date of each quarterly result in data/india/filings (2,685 entities, from 2018); a result counts if its as-of date (IST, date only) is within the 3 sessions up to and including the signal day. US store: closes and volume only (no opens, highs or lows), survivors-only.

## Signal (India), evaluated on session t after the close; all must hold
1. Liquid on t-1: 20-session average traded value >= Rs 2 crore and raw price >= Rs 20.
2. Gap: adjusted open(t) / close(t-1) - 1 >= +10%.
3. Volume(t) >= 3 x the mean volume of sessions t-50 to t-1 (at least 40 valid).
4. A quarterly result with as-of date in [t-3, t] sessions.
5. Neglected: close(t-1) / close(t-61) - 1 between -20% and +20%.
6. Market: the spliced index (Nifty 500 / BSE 500) 10-session mean above its 20-session mean on t-1.
7. Close in the upper half of the day's range: (close - low) / (high - low) >= 0.5 on raw values, high > low.
Entry: close of t (adjusted close). Stop: the raw low of t scaled to the adjusted close (low x close_adj / close_raw); exit at the close of the first session j in t+1 to t+60 whose close is below the stop, or below the 10-session mean of closes including j (variant A) / the 20-session mean (variant B), or at the close of t+60. One open trade per symbol; a signal while the same symbol is held is skipped. Exit at a close (market-on-close), never an open.
Cost: 1.3% round trip (house, delivery).

## Signal (US, information only)
Close-to-close gap >= +10% on t, volume >= 3 x the 50-session mean, 60-session return -20% to +20%, SPY 10-session mean above 20-session mean on t-1, liquid ($2M average traded value, $5). No catalyst filter (no earnings dates in the store) and no range test (no highs or lows). Entry at the close of t; stop: close below the close of t-1 (gap filled); exit on the first close below the 10-session mean or after 60 sessions. Cost 0.4%. Variant A exit only.

## Measures
Per trade: net return after cost; excess over the index return from t to the exit date. Report n, mean, median, winners, profit factor (sum of winners / sum of absolute losers), mean excluding the best two, mean excess over the index, by year and by half (India: signals 2019 to 2022 and 2023 on; US: 2017 to 2021 and 2022 on). Trades still open at the last data date are marked at the last close and counted, flagged.

## Bar (India, each variant separately; all must hold)
n >= 150 overall and >= 50 in each half; mean net return > 0 in both halves; profit factor >= 1.3 overall; mean excess over the index > 0 in both halves; mean net excluding the best two trades > 0.
Family of 2 variants. A pass of both is one finding, not two; a pass of one only is read with the other as the control. Events overlap and no capital limit is applied, so a pass is a candidate for a portfolio-level replay, not for a book.

## Not tested
The 5-minute opening-range-high entry (needs intraday history; a forward 5-minute log is a separate, later step); portfolio-level sizing; the market filter alone; options. One run.

## Results (one run per market; docs/replay/EPIVOT-output.txt)
India: 48 signals in total (9 in 2019-2022, 39 from 2023); none in 2019 or 2020, so the results-filing catalyst filter, not the market, set the sample (the filings store gives usable as-of dates mainly from 2021). Variant A (exit below the 10-session mean): mean net +3.14% per trade (median -1.36%, 42% winners, profit factor 1.96, mean excluding the best two +1.31%, excess over the index +2.10%, average hold 10 sessions). Variant B (20-session mean): mean net +5.01% (median -1.92%, 44% winners, profit factor 2.42, excluding the best two +2.54%, excess +3.64%, average hold 17 sessions). Both are positive in both halves, but 2023 was flat (A +0.06%, B -0.58%) and 2026 weak for A (-0.29%).
Bar: both variants FAIL, on sample size only: n 48 against 150 required (and 9 in the first half against 50). Every other condition (mean net above zero in both halves, profit factor at least 1.3, excess over the index above zero in both halves, mean excluding the best two above zero) is met on this small sample.
US (information only; closes and volume only, no catalyst filter, survivors-only store): 2,767 signals, mean net +0.07% (median -1.60%, 42% winners, profit factor 1.02), excess over SPY -0.35%. The generic gap-plus-volume pivot has no edge after cost without the earnings filter and the range test.

## Disclosure and verdict
- Registered verdict: FAIL (underpowered, not a negative finding). The point estimates match the setup's published profile (low hit rate, a few large winners carrying the mean) but 48 trades cannot tell skill from luck; the mean excluding the best two is +1.3% (A) and +2.5% (B), against a trade standard error of several points.
- The US run says the earnings gap alone is not enough; the extra filters (results within 3 sessions, neglected stock, upper-half close, market filter) are what a larger India sample would have to show matter, and the US store cannot test them.
- Not done: the signal count without the results filter was not examined (that would be a second look at spent data); portfolio sizing; the 5-minute opening-range entry.
- Next step if wanted: widen the sample on its own registration, either with a wider results-date source (NSE board-meeting dates exist for about 500 names, 2019 on, in data/india/results-dates.json) or a forward log from today with no change to the rules. The forward log needs about 150 signals; at about 2 a month that is years, so a wider historical sample is the only practical route.
