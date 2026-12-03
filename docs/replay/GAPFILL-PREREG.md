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

## Results (one run; docs/replay/GAPFILL-output.txt)
60 sessions, 4 Sep to 3 Dec 2026; 64,954 symbol-days used, 17,473 dropped by the registered open-mismatch rule (Yahoo's 09:15 open differs from the bhav open by more than 0.5%). All four buckets FAIL on the primary 09:20 fill; none passes on any later fill after the 0.40% cost.
- Gap <= -3% long (285 events): excess gross F0 -0.05%, F1 +0.03%, F2 +0.12%, F3 +0.29%; after cost -0.45% / -0.37% / -0.28% / -0.11%; F1 positive in 6 of 12 weeks; the 09:20 price was already the day's low in 17.9% of events.
- Gap -3% to -1% long (3,074): +0.59% at the print, +0.25% at 09:20; after cost +0.19% at the print, -0.15% at 09:20; 3 of 14 weeks.
- Gap +1% to +3% short (5,155): +0.18% at the print, -0.08% at 09:20; after cost -0.48%; 1 of 14 weeks.
- Gap >= +3% short (411): +0.32% at the print, +0.18% at 09:20; after cost -0.22%; 5 of 13 weeks; 14.1% already at the day's high.
## Disclosure and verdict
The mismatch rule removed about 68% of the expected gap <= -3% events (285 of roughly 900 at the long-run rate), so the strongest bucket rests on the minority where Yahoo's first bar matches the NSE auction price. That removal is itself informative: where the printed open and the first continuous trade differ by more than 0.5%, the print is not a price a trader gets. The window is one regime and 12 to 14 weeks. Verdict: the gap-fade edge in C-279 is not capturable at a fill after the opening print on this sample; the idea is closed. No forward log is opened. Not tested: fills between 09:15 and 09:20 (1-minute bars cover only 7 sessions), limit orders in the pre-open session, any slippage beyond 0.4%.
