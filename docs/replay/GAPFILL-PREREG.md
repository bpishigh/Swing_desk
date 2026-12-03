# GAPFILL: is the gap-fade edge (C-279, G2) still there at a fill you can actually get? Registered 4 Dec 2026, before the analysis run
Paper only; not financial advice. C-279's control showed the daily-bar gap edge sits in trades where the open was the day's extreme, so the opening print itself is not tradable. Question: using 5-minute bars, does the gap-fade edge survive entry at a time after the open?

## Data
Yahoo chart API, 5-minute bars, last 60 sessions (4 Sep to 3 Dec 2026), liquid NSE names as of 3 Dec 2026 (20-session average traded value >= Rs 2 crore, raw price >= Rs 20; list in data/india/intraday-universe.json). Probe 4 Dec 2026 (data/probe-yahoo-intraday.json): bars 09:15 to 15:25 IST, 60 sessions. Per symbol and session the collector keeps six numbers: open of the 09:15 bar (opening print), close of the 09:15 bar (price at about 09:20), open of the 09:30 bar, open of the 10:00 bar, close of the 15:25 bar. Previous close, official open and official close come from the desk's bhav files; a symbol-day is dropped if Yahoo's opening print differs from the bhav open by more than 0.5% (adjustment or data fault).

## Events and fills
Gap = bhav open / previous bhav close - 1. Buckets as in C-279: <= -3% (long), -3% to -1% (long), +1% to +3% (short), >= +3% (short). Entry fills, each exit at the official close of the same day:
- F0 opening print (bhav open): the C-279 figure on this window.
- F1 close of the 09:15 bar (about 09:20): PRIMARY.
- F2 open of the 09:30 bar. F3 open of the 10:00 bar.
Excess = the stock's entry-to-close return minus the median liquid stock's return over the same interval that day (long side), sign reversed for shorts. Cost 0.4% round trip (intraday, as C-279 G2).

## Bar
Per bucket, on F1: at least 150 events; mean excess after cost > 0; and positive in at least 60% of calendar weeks with at least 10 events. Reported for information: F0, F2, F3, mean gross, share of events where the 09:20 price is already past the day's extreme. Sample is one regime (60 sessions), so a pass means only a candidate for a forward log, not a strategy. One run; family of 4 buckets.

## Not tested
Slippage beyond the 0.4% cost, order rejection, capacity, shorting restrictions in specific stocks, and anything after these 60 sessions.
