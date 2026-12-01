# CORPACT: do corporate-action events (buybacks, rights, bonus, split, demerger) leave a tradable drift? India. Registered 2 Dec 2026, before the run
Paper only; not financial advice. Package 22 of the strategy list. Data: NSE corporate-action history by ex-date, 2010 to 2026 (data/india/corp-actions-history-pre2019.json and corp-actions-history.json). Only ex-dates are stored, not announcement dates, so every window is anchored on the ex-date and starts no earlier than 10 sessions before it (record dates and ex-dates are announced at least that far ahead for buybacks and rights; a stated assumption, not checked per event).
## Events (typed from the subject text; duplicates by symbol, type and ex-date removed)
Buyback (text has buy back), rights, bonus, split (split, sub-division, face value), demerger (demerger, arrangement, scheme of). Dividends are not tested here.
## Windows (fixed; 10 cells)
RUNIN: close of ex-date minus 11 sessions to close of ex-date minus 1 session (buyback, rights). P60: ex-date close to 60 sessions later (all five). P250: ex-date close to 250 sessions later (bonus, split, demerger). Return is on the split- and bonus-adjusted close (continuous across the ex-date); excess is against the Nifty 500 (BSE 500 before it exists) over the same dates.
## Universe
Liquid on the ex-date: 20-session average traded value >= Rs 2 crore and raw price >= Rs 20. Events with no price on the start or end date are dropped and counted.
## Halves
Ex-dates 2011-01 to 2018-12 and 2019-01 to the last date with a complete window.
## Bar (each cell, both halves)
n >= 60 events per half; median excess >= +2 points (RUNIN, P60) or >= +5 points (P250); share of events with positive excess >= 55%; and, with at least 8 events in a calendar year, a positive median in at least 60% of such years. Ten cells are read, so one false pass is expected by chance; the by-year line is the guard.
## Pass means
A pass means a candidate entry and exit rule exists for a registered forward paper book (entry at the window start, exit at its end, equal weight, the usual stop and costs); nothing is built from this run alone. One run; family of 10.
