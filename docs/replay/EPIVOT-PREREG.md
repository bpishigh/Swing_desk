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
