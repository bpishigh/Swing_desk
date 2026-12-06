# INDEXADD: do stocks added to NSE's broad indices gain between the announcement and the effective date? India only. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Second cell of the index-change idea (C-284 was the deletion cell and failed). Source (not evidence): the 6 Dec 2026 research run; index funds must buy additions at the close before the effective date, and published studies find a positive run between announcement and effective date. Desk reason: a short, public, calendar-driven window with no intraday fill needed.

## Data
Same frozen list as C-284 (data/india/index-changes.json, 17 reviews, Feb 2018 to Feb 2026; Mar 2019, pre-2018 and Aug 2026 missing; Aug 2021 from a third-party copy). Same harness and price store.

## Event definition (mechanical)
An addition event is a symbol in an "included" list (Nifty 50, Next 50 or Midcap 150) with:
1. Drop it if the same release lists it as excluded from a higher tier (a demotion, not an addition). Drop corporate-action and reconstruction names (YESBANK 2020; and any added through a merger or demerger named in the release notes).
2. One event per symbol per release; tier = highest tier it was added to (N50, N2, MID). Tier is information only.
3. At least 260 sessions of price history before the entry date (drops new listings); entry liquidity as C-284 (20-session average traded value >= Rs 2 crore, raw close >= Rs 20).

## Rule (one run, no tuning)
- Entry: close of the first session strictly after the announcement date (NSE publishes after the close; entering on the announcement date's close would be lookahead).
- Exit: close of the last session before the effective date (the file's closeOf date), when index funds trade. Events where that exit is not at least 5 sessions after entry are dropped and counted.
- Return: close-to-close adjusted return minus 1.3% round trip (conservative; a delivery round trip).
- Benchmarks over the same dates: (a) Nifty 500; (b) equal-weight average return of all names liquid at entry (control).
- Abnormal = net return minus benchmark.

## Reported
n and drop counts, mean and median net, mean abnormal against (a) and (b), event t, review-clustered t, share positive, halves (effective before 2022 / from 2022), by tier, by review, mean ex best 2, mean holding sessions, and (information only) the average return from the announcement-date close to the entry close, i.e. what the announcement jump leaves behind.

## Bar (all must hold)
1. Mean abnormal against Nifty 500 > 0 with event t > 2.
2. Review-clustered t > 1.65.
3. Mean abnormal > 0 in both halves.
4. Mean abnormal against the equal-weight liquid control > 0.
5. Mean ex best 2 > 0.

## Pass means
A candidate for a registered calendar sleeve (buy additions the session after each semi-annual announcement, sell the close before the effective date; five or six short windows a year, mostly cash otherwise). Nothing is built from this run.

## Not tested
Selling short deletions (not possible in the cash book); holding past the effective date; Nifty Next 50 or Midcap 150 additions that follow a mid-cycle replacement; the March 2019 review and pre-2018 reviews; sectoral and smallcap index changes. One run; family of 1 (one cell: the C-284 deletion cell is the other, already closed).
